import { redirect } from 'next/navigation'
import { getSession } from '@/utils/auth'

export default async function Home() {
  const session = await getSession()

  if (!session) {
    redirect('/login')
  }

  redirect(`/${session.rol}`)
}
