import { useEffect, useState } from 'react'

export function AnimatedDots() {
  const [count, setCount] = useState(1)

  useEffect(() => {
    const id = setInterval(() => setCount((c) => (c % 3) + 1), 500)
    return () => clearInterval(id)
  }, [])

  return <span className="inline-block w-5 text-left">{''.padEnd(count, '.')}</span>
}
