import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'

export async function POST(req: NextRequest) {
  try {
    const { name, email, subject, message } = (await req.json()) as {
      name?: string
      email?: string
      subject?: string
      message?: string
    }
    if (!name || !email || !message) {
      return NextResponse.json({ error: 'Name, email and message are required' }, { status: 400 })
    }
    const entry = await db.contactMessage.create({
      data: { name, email, subject: subject || 'General', message },
    })
    return NextResponse.json({ success: true, id: entry.id })
  } catch (e) {
    return NextResponse.json({ error: (e as Error).message }, { status: 500 })
  }
}
