import { Routes, Route, Navigate } from 'react-router-dom'
import { useAuth } from './context/AuthContext'
import Navbar from './components/Navbar'
import Home from './pages/Home'
import Login from './pages/Login'
import Register from './pages/Register'
import PostDetail from './pages/PostDetail'
import CreatePost from './pages/CreatePost'
import Profile from './pages/Profile'
import Admin from './pages/Admin'
import EditPost from './pages/EditPost'

function ProtectedRoute({ children }) {
    const { user, loading } = useAuth()
    if (loading) return null
    if (!user) return <Navigate to="/login" />
    return children
}

function StaffRoute({ children }) {
    const { user, loading } = useAuth()
    if (loading) return null
    if (!user || !user.is_staff) return <Navigate to="/" />
    return children
}

export default function App() {
    return (
        <>
            <Navbar />
            <div className="container py-4">
                <Routes>
                    <Route path="/" element={<Home />} />
                    <Route path="/login" element={<Login />} />
                    <Route path="/register" element={<Register />} />
                    <Route path="/post/:id" element={<PostDetail />} />
                    <Route path="/create" element={<ProtectedRoute><CreatePost /></ProtectedRoute>} />
                    <Route path="/profile/:id" element={<Profile />} />
                    <Route path="/post/:id/edit" element={<ProtectedRoute><EditPost /></ProtectedRoute>} />
                    <Route path="/admin" element={<StaffRoute><Admin /></StaffRoute>} />
                    <Route path="*" element={
                        <div className="text-center mt-5">
                            <h2>404</h2>
                            <p className="text-muted">Страница не найдена</p>
                            <a href="/" className="btn btn-dark mt-2">На главную</a>
                        </div>
                    } />
                </Routes>
            </div>
        </>
    )
}
