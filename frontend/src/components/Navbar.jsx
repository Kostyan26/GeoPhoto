import { Link, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'

export default function Navbar() {
    const { user, logout } = useAuth()
    const navigate = useNavigate()

    function handleLogout() {
        logout()
        navigate('/')
    }

    return (
        <nav className="navbar navbar-expand-md navbar-dark bg-dark">
            <div className="container">
                <Link className="navbar-brand" to="/">GeoPhoto</Link>
                <button className="navbar-toggler" type="button" data-bs-toggle="collapse" data-bs-target="#nav">
                    <span className="navbar-toggler-icon"></span>
                </button>
                <div className="collapse navbar-collapse" id="nav">
                    <ul className="navbar-nav ms-auto align-items-md-center gap-2">
                        {user ? (
                            <>
                                <li className="nav-item">
                                    <Link className="nav-link" to={'/profile/' + user.id}>{user.username}</Link>
                                </li>
                                {user.is_staff && (
                                    <li className="nav-item">
                                        <Link className="nav-link" to="/admin">Админка</Link>
                                    </li>
                                )}
                                <li className="nav-item">
                                    <button className="btn btn-outline-light btn-sm" onClick={handleLogout}>
                                        Выйти
                                    </button>
                                </li>
                            </>
                        ) : (
                            <>
                                <li className="nav-item">
                                    <Link className="nav-link" to="/login">Войти</Link>
                                </li>
                                <li className="nav-item">
                                    <Link className="btn btn-outline-light btn-sm" to="/register">Регистрация</Link>
                                </li>
                            </>
                        )}
                    </ul>
                </div>
            </div>
        </nav>
    )
}
