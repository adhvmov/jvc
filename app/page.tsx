import { getCategories } from '@/utils/api'
import HomeContent from '@/components/home/HomeContent'

export const dynamic = 'force-dynamic'

export default async function HomePage() {
  const categories = await getCategories()

  return <HomeContent categories={categories} />
}
