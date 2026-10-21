This is a [Next.js](https://nextjs.org) project bootstrapped with [`create-next-app`](https://nextjs.org/docs/app/api-reference/cli/create-next-app).

## Configuración de autorizaciones de movimientos

Configura estas variables únicamente en el entorno del servidor:

- `SESSION_SECRET`: secreto aleatorio de al menos 32 caracteres para firmar las sesiones.
- `SUPABASE_SERVICE_ROLE_KEY`: clave `service_role` de Supabase. No debe tener prefijo `NEXT_PUBLIC_` ni exponerse al navegador.

Aplica la migración `supabase/migrations/202610210001_movement_authorizations.sql` en el proyecto Supabase antes de iniciar la aplicación. La migración crea la tabla de solicitudes y la función transaccional que valida el token y ejecuta la operación autorizada.

Los tokens se muestran una sola vez al administrador, son de un solo uso y expiran en 15 minutos. Después de cambiar `SESSION_SECRET`, las sesiones activas anteriores dejan de ser válidas y cada usuario deberá iniciar sesión nuevamente.

## Getting Started

First, run the development server:

```bash
npm run dev
# or
yarn dev
# or
pnpm dev
# or
bun dev
```

Open [http://localhost:3000](http://localhost:3000) with your browser to see the result.

You can start editing the page by modifying `app/page.tsx`. The page auto-updates as you edit the file.

This project uses [`next/font`](https://nextjs.org/docs/app/building-your-application/optimizing/fonts) to automatically optimize and load [Geist](https://vercel.com/font), a new font family for Vercel.

## Learn More

To learn more about Next.js, take a look at the following resources:

- [Next.js Documentation](https://nextjs.org/docs) - learn about Next.js features and API.
- [Learn Next.js](https://nextjs.org/learn) - an interactive Next.js tutorial.

You can check out [the Next.js GitHub repository](https://github.com/vercel/next.js) - your feedback and contributions are welcome!

## Deploy on Vercel

The easiest way to deploy your Next.js app is to use the [Vercel Platform](https://vercel.com/new?utm_medium=default-template&filter=next.js&utm_source=create-next-app&utm_campaign=create-next-app-readme) from the creators of Next.js.

Check out our [Next.js deployment documentation](https://nextjs.org/docs/app/building-your-application/deploying) for more details.
