import { Posthawk } from 'posthawk';

interface Env {
  POSTHAWK_API_KEY: string;
  POSTHAWK_FROM_EMAIL: string;
}

interface SendRequest {
  email?: string;
  name?: string;
}

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    // GET — friendly landing message so people hitting the URL in a
    // browser see what the endpoint expects instead of a confusing 405.
    if (request.method === 'GET') {
      return new Response(
        'POST { "email": "user@example.com", "name": "Alex" } as JSON to send a welcome email.',
        { status: 200, headers: { 'Content-Type': 'text/plain' } },
      );
    }

    if (request.method !== 'POST') {
      return new Response('Method not allowed', { status: 405 });
    }

    let body: SendRequest;
    try {
      body = (await request.json()) as SendRequest;
    } catch {
      return Response.json(
        { error: { name: 'validation_error', message: 'Body must be valid JSON.' } },
        { status: 400 },
      );
    }

    const { email, name } = body;
    if (!email || !name) {
      return Response.json(
        { error: { name: 'validation_error', message: 'Both `email` and `name` are required.' } },
        { status: 400 },
      );
    }

    const posthawk = new Posthawk(env.POSTHAWK_API_KEY);
    const { data, error } = await posthawk.emails.send({
      from: env.POSTHAWK_FROM_EMAIL,
      to: email,
      subject: `Welcome, ${name}!`,
      html: `
        <h1 style="font-family: -apple-system, sans-serif;">Hey ${name},</h1>
        <p style="font-family: -apple-system, sans-serif; color: #555; line-height: 1.6;">
          This message was sent from a Cloudflare Worker running on the global edge network,
          handed off to <a href="https://posthawk.dev" style="color: #8262ff;">Posthawk</a>,
          and delivered through AWS SES. From request to inbox in under a second.
        </p>
      `,
    });

    if (error) {
      // Posthawk returns the Resend-style envelope { name, message, requestId, ... }.
      // Surface it so the caller can see what failed.
      return Response.json({ error }, { status: 400 });
    }

    return Response.json({ id: data!.id });
  },
} satisfies ExportedHandler<Env>;
