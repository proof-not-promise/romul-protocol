import { useWatch } from './hooks'

export default function App() {
  useWatch()
  return (
    <main>
      <appkit-button />
      <appkit-network-button />
    </main>
  )
}
