import { NextRequest } from 'next/server'
import { prisma } from '@/lib/prisma'
import { stripe, constructWebhookEvent } from '@/lib/stripe'
import { getEffectivePlan } from '@/lib/auth'
import Stripe from 'stripe'

type PaidPlan = 'FREE' | 'STARTER' | 'PRO'

function planFromPriceId(priceId: string | undefined): PaidPlan {
  if (priceId && priceId === process.env.STRIPE_PRO_PRICE_ID) return 'PRO'
  if (priceId && priceId === process.env.STRIPE_STARTER_PRICE_ID) return 'STARTER'
  return 'FREE'
}

async function resolveUserId(
  sub: Stripe.Subscription,
  fallbackUserId?: string | null
): Promise<string | null> {
  if (sub.metadata?.userId) return sub.metadata.userId
  if (fallbackUserId) return fallbackUserId

  const customerId = typeof sub.customer === 'string' ? sub.customer : sub.customer.id
  const existing = await prisma.userSubscription.findUnique({
    where: { stripeCustomerId: customerId },
    select: { userId: true },
  })
  return existing?.userId ?? null
}

/**
 * Writes the subscription's current state to the database and keeps the
 * user's role in step with it. Every event handler calls this with a
 * subscription freshly retrieved from Stripe, so events arriving out of
 * order still end with the latest state.
 */
async function syncSubscription(sub: Stripe.Subscription, userId: string) {
  const customerId = typeof sub.customer === 'string' ? sub.customer : sub.customer.id
  const priceId = sub.items.data[0]?.price.id
  const plan: PaidPlan = sub.status === 'canceled' ? 'FREE' : planFromPriceId(priceId)

  if (sub.status !== 'canceled' && plan === 'FREE') {
    console.warn(`[stripe webhook] Unknown price ${priceId} on subscription ${sub.id}`)
  }

  // A late event for an old subscription must not downgrade a newer, live one.
  const existing = await prisma.userSubscription.findUnique({
    where: { userId },
    select: { stripeSubscriptionId: true, plan: true, status: true },
  })
  if (
    existing?.stripeSubscriptionId &&
    existing.stripeSubscriptionId !== sub.id &&
    getEffectivePlan(existing) !== 'FREE' &&
    getEffectivePlan({ plan, status: sub.status }) === 'FREE'
  ) {
    console.info(`[stripe webhook] Ignoring ${sub.id} (${sub.status}); user has live ${existing.stripeSubscriptionId}`)
    return
  }

  const data = {
    stripeCustomerId: customerId,
    stripeSubscriptionId: sub.id,
    stripePriceId: priceId ?? null,
    plan,
    status: sub.status,
    currentPeriodStart: new Date(sub.current_period_start * 1000),
    currentPeriodEnd: new Date(sub.current_period_end * 1000),
    cancelAtPeriodEnd: sub.cancel_at_period_end,
  }

  await prisma.userSubscription.upsert({
    where: { userId },
    create: { userId, ...data },
    update: data,
  })

  const user = await prisma.user.findUnique({ where: { id: userId }, select: { role: true } })
  if (user && user.role !== 'ADMIN') {
    await prisma.user.update({
      where: { id: userId },
      data: { role: getEffectivePlan({ plan, status: sub.status }) },
    })
  }
}

export async function POST(req: NextRequest) {
  const body = await req.text()
  const signature = req.headers.get('stripe-signature')

  if (!signature) {
    return Response.json({ error: 'No signature' }, { status: 400 })
  }

  let event: Stripe.Event
  try {
    event = constructWebhookEvent(Buffer.from(body), signature)
  } catch (err) {
    console.error('[stripe webhook] Invalid signature', err)
    return Response.json({ error: 'Invalid signature' }, { status: 400 })
  }

  try {
    switch (event.type) {
      case 'checkout.session.completed': {
        const session = event.data.object as Stripe.Checkout.Session
        if (session.mode !== 'subscription' || !session.subscription) break

        const subscriptionId =
          typeof session.subscription === 'string' ? session.subscription : session.subscription.id
        const sub = await stripe.subscriptions.retrieve(subscriptionId)
        const userId = await resolveUserId(sub, session.metadata?.userId)
        if (!userId) {
          console.warn(`[stripe webhook] No user for checkout session ${session.id}`)
          break
        }

        await syncSubscription(sub, userId)
        break
      }

      case 'customer.subscription.created':
      case 'customer.subscription.updated':
      case 'customer.subscription.deleted': {
        const eventSub = event.data.object as Stripe.Subscription
        // A deleted subscription can still be retrieved; it comes back as canceled.
        const sub = await stripe.subscriptions.retrieve(eventSub.id)
        const userId = await resolveUserId(sub)
        if (!userId) {
          console.warn(`[stripe webhook] No user for subscription ${sub.id}`)
          break
        }

        await syncSubscription(sub, userId)
        break
      }
    }

    return Response.json({ received: true })
  } catch (error) {
    console.error('[stripe webhook] Processing error', error)
    return Response.json({ error: 'Webhook processing failed' }, { status: 500 })
  }
}
