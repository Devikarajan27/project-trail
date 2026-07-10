import { BrowserRouter, Routes, Route } from 'react-router-dom'
import { GameProvider } from './context/GameContext'
import LandingPage from './pages/LandingPage'
import LoginPage from './pages/LoginPage'
import DashboardPage from './pages/DashboardPage'
import ProfessorDashboard from './pages/ProfessorDashboard'
import StudentAnalytics from './pages/StudentAnalytics'
import WorldMapPage from './pages/WorldMapPage'
import TopicPage from './pages/TopicPage'
import BossBattle from './pages/BossBattle'
import MentorPage from './pages/MentorPage'
import ScoreboardPage from './pages/ScoreboardPage'
import SettingsPage from './pages/SettingsPage'
import ApiKeyPage from './pages/ApiKeyPage'
import ModuleGamesPage from './pages/ModuleGamesPage'
import PracticeMode from './components/PracticeMode'
import FixTheFlow from './pages/games/FixTheFlow'
import PredictOutput from './pages/games/PredictOutput'
import WhichPath from './pages/games/WhichPath'
import NameThatVariable from './pages/games/NameThatVariable'
import DebugOrDie from './pages/games/DebugOrDie'
import TypeSorting from './pages/games/TypeSorting'
import FunctionBuilder from './pages/games/FunctionBuilder'
import LoopTracer from './pages/games/LoopTracer'
import RecursionUnravel from './pages/games/RecursionUnravel'
import BuildTheClass from './pages/games/BuildTheClass'
import ErrorHunter from './pages/games/ErrorHunter'
import RealWorldMission from './pages/games/RealWorldMission'
import PackageQuest from './pages/games/PackageQuest'

function AppWrapper() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<LandingPage />} />
        <Route path="/login" element={<LoginPage />} />
        <Route path="/dashboard" element={<DashboardPage />} />
        <Route path="/professor" element={<ProfessorDashboard />} />
        <Route path="/student-analytics" element={<StudentAnalytics />} />
        <Route path="/map" element={<WorldMapPage />} />
        <Route path="/topic" element={<TopicPage />} />
        <Route path="/practice/:topicSlug" element={<PracticeMode />} />
        <Route path="/boss-battle" element={<BossBattle />} />
        <Route path="/mentor" element={<MentorPage />} />
        <Route path="/scoreboard" element={<ScoreboardPage />} />
        <Route path="/settings" element={<SettingsPage />} />
        <Route path="/api-key" element={<ApiKeyPage />} />
        <Route path="/module-games" element={<ModuleGamesPage />} />
        <Route path="/game/fix-the-flow" element={<FixTheFlow />} />
        <Route path="/game/predict-the-output" element={<PredictOutput />} />
        <Route path="/game/which-path" element={<WhichPath />} />
        <Route path="/game/name-that-variable" element={<NameThatVariable />} />
        <Route path="/game/debug-or-die" element={<DebugOrDie />} />
        <Route path="/game/type-sorting" element={<TypeSorting />} />
        <Route path="/game/function-builder" element={<FunctionBuilder />} />
        <Route path="/game/loop-tracer" element={<LoopTracer />} />
        <Route path="/game/recursion-unravel" element={<RecursionUnravel />} />
        <Route path="/game/build-the-class" element={<BuildTheClass />} />
        <Route path="/game/error-hunter" element={<ErrorHunter />} />
        <Route path="/game/real-world-mission" element={<RealWorldMission />} />
        <Route path="/game/package-quest" element={<PackageQuest />} />
      </Routes>
    </BrowserRouter>
  )
}

function App() {
  return (
    <GameProvider>
      <AppWrapper />
    </GameProvider>
  )
}

export default App
