import { Routes, Route } from 'react-router-dom'
import { Layout } from './components/Layout'
import { Home } from './pages/Home'
import { AudioAnalysis } from './pages/AudioAnalysis'
import { VoiceComparison } from './pages/VoiceComparison'
import { History } from './pages/History'

function App() {
  return (
    <Routes>
      <Route path="/" element={<Layout />}>
        <Route index element={<Home />} />
        <Route path="analyse" element={<AudioAnalysis />} />
        <Route path="compare" element={<VoiceComparison />} />
        <Route path="history" element={<History />} />
      </Route>
    </Routes>
  )
}

export default App