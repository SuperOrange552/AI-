import { Routes, Route } from "react-router-dom"
import Layout from "./components/Layout"
import { AvatarProvider } from "./contexts/AvatarContext"
import { VoiceProvider } from "./contexts/VoiceContext"
import { VideoProvider } from "./contexts/VideoContext"
import Dashboard from "./pages/Dashboard"
import AvatarsPage from "./pages/AvatarsPage"
import VoicesPage from "./pages/VoicesPage"
import CreatePage from "./pages/CreatePage"
import VideosPage from "./pages/VideosPage"
import MediaAssetsPage from "./pages/MediaAssetsPage"
import DouyinHotTopicsPage from "./pages/DouyinHotTopicsPage"
import PublishAssistantPage from "./pages/PublishAssistantPage"

export default function App() {
  return (
    <AvatarProvider>
      <VoiceProvider>
        <VideoProvider>
          <Routes>
            <Route element={<Layout />}>
              <Route index element={<Dashboard />} />
              <Route path="avatars" element={<AvatarsPage />} />
              <Route path="voices" element={<VoicesPage />} />
              <Route path="media-assets" element={<MediaAssetsPage />} />
              <Route path="douyin-hot-topics" element={<DouyinHotTopicsPage />} />
              <Route path="publish-assistant" element={<PublishAssistantPage />} />
              <Route path="create" element={<CreatePage />} />
              <Route path="videos" element={<VideosPage />} />
            </Route>
          </Routes>
        </VideoProvider>
      </VoiceProvider>
    </AvatarProvider>
  )
}
