import { useVerificationStore } from './store/useVerificationStore'
import { useVerificationStream } from './api/useVerificationStream'
import { UploadZone } from './components/UploadZone'
import { DocumentViewer } from './components/DocumentViewer'
import { ResultsSidePanel } from './components/ResultsSidePanel'
import { ConfettiTrigger } from './components/ConfettiTrigger'

function VerificationLayout() {
  const jobId = useVerificationStore((s) => s.jobId)
  useVerificationStream(jobId)

  return (
    <div className="flex flex-col h-screen bg-white">
      {/* Minimal top bar — score lives in the side panel now */}
      <header className="flex items-center justify-between px-4 py-2 border-b bg-white z-10 flex-shrink-0">
        <span className="text-sm font-semibold text-gray-800">Citation Checker</span>
      </header>

      {/* Split layout */}
      <div className="flex flex-1 overflow-hidden">
        {/* Document — left */}
        <div className="flex-1 overflow-hidden relative">
          <DocumentViewer />
        </div>

        {/* Score + Citations — right */}
        <div className="w-[420px] xl:w-[500px] flex-shrink-0 overflow-hidden">
          <ResultsSidePanel />
        </div>
      </div>

      {/* Confetti fires when verification completes */}
      <ConfettiTrigger />
    </div>
  )
}

export default function App() {
  const jobId = useVerificationStore((s) => s.jobId)
  return jobId ? <VerificationLayout /> : <div className="h-screen"><UploadZone /></div>
}
