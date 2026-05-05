import { createContext, useContext, useState, useEffect } from 'react'

const AuthContext = createContext(null)

export function AuthProvider({ children }) {
    const [user, setUser] = useState(null)
    const [loading, setLoading] = useState(true)

    useEffect(() => {
        const token = localStorage.getItem('token')
        if (!token) {
            setLoading(false)
            return
        }
        fetch('/api/auth/me', {
            headers: { Authorization: 'Bearer ' + token },
        })
            .then(function(r) {
                if (r.ok) return r.json()
                throw new Error()
            })
            .then(function(data) {
                setUser(data.user)
            })
            .catch(function() {
                localStorage.removeItem('token')
            })
            .finally(function() {
                setLoading(false)
            })
    }, [])

    function login(token, userData) {
        localStorage.setItem('token', token)
        setUser(userData)
    }

    function logout() {
        localStorage.removeItem('token')
        setUser(null)
    }

    return (
        <AuthContext.Provider value={{ user, loading, login, logout }}>
            {children}
        </AuthContext.Provider>
    )
}

export function useAuth() {
    return useContext(AuthContext)
}
