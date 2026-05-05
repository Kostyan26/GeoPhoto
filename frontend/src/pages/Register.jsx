import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { apiRegister } from '../api'
import { useAuth } from '../context/AuthContext'

export default function Register() {
    const [username, setUsername] = useState('')
    const [email, setEmail] = useState('')
    const [password, setPassword] = useState('')
    const [error, setError] = useState('')
    const { login } = useAuth()
    const navigate = useNavigate()

    async function handleSubmit(e) {
        e.preventDefault()
        setError('')
        const data = await apiRegister(username, email, password)
        if (data.error) {
            setError(data.error)
            return
        }
        login(data.token, data.user)
        navigate('/')
    }

    return (
        <div className="row justify-content-center">
            <div className="col-md-5">
                <div className="card shadow-sm">
                    <div className="card-body p-4">
                        <h4 className="card-title mb-4">Регистрация</h4>
                        {error && (
                            <div className="alert alert-danger py-2">{error}</div>
                        )}
                        <form onSubmit={handleSubmit}>
                            <div className="mb-3">
                                <label className="form-label">Имя пользователя</label>
                                <input
                                    type="text"
                                    className="form-control"
                                    value={username}
                                    onChange={function(e) { setUsername(e.target.value) }}
                                    required
                                />
                            </div>
                            <div className="mb-3">
                                <label className="form-label">Email</label>
                                <input
                                    type="email"
                                    className="form-control"
                                    value={email}
                                    onChange={function(e) { setEmail(e.target.value) }}
                                    required
                                />
                            </div>
                            <div className="mb-3">
                                <label className="form-label">Пароль</label>
                                <input
                                    type="password"
                                    className="form-control"
                                    value={password}
                                    onChange={function(e) { setPassword(e.target.value) }}
                                    required
                                />
                            </div>
                            <button type="submit" className="btn btn-dark w-100">Зарегистрироваться</button>
                        </form>
                        <div className="mt-3 text-center">
                            <Link to="/login">Уже есть аккаунт? Войти</Link>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    )
}
