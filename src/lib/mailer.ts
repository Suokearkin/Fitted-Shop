import nodemailer from 'nodemailer'

let transporter: ReturnType<typeof nodemailer.createTransport> | null = null

function getTransporter() {
  if (transporter) return transporter
  transporter = nodemailer.createTransport({
    host: process.env.SMTP_HOST,
    port: Number(process.env.SMTP_PORT || 587),
    secure: process.env.SMTP_PORT === '465',
    auth: {
      user: process.env.SMTP_USER,
      pass: process.env.SMTP_PASSWORD,
    },
  })
  return transporter
}

export async function sendPasswordResetEmail(to: string, resetUrl: string) {
  await getTransporter().sendMail({
    from: process.env.SMTP_FROM || 'FITTED® <no-reply@fitted.example.com>',
    to,
    subject: 'Reset your FITTED® password',
    html: `
      <div style="font-family:sans-serif;max-width:480px;margin:0 auto;padding:24px">
        <p style="letter-spacing:0.15em;font-size:11px;color:#888;text-transform:uppercase">FITTED®</p>
        <h2 style="font-weight:900;letter-spacing:-0.02em">Reset your password</h2>
        <p style="color:#444;line-height:1.6">
          We received a request to reset your password. Click the button below to choose a new one.
          This link expires in 1 hour. If you didn't request this, you can safely ignore this email.
        </p>
        <p style="margin:32px 0">
          <a href="${resetUrl}" style="background:#111;color:#fff;padding:12px 24px;text-decoration:none;letter-spacing:0.1em;font-size:13px;font-weight:600">RESET PASSWORD</a>
        </p>
        <p style="color:#999;font-size:12px">Or paste this link into your browser: ${resetUrl}</p>
      </div>
    `,
  })
}
