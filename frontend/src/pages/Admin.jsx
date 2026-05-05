import { useEffect, useState } from 'react'
import {
    getAdminStats, getAdminUsers, toggleBan, adminResetPassword,
    getAdminPosts, deletePost,
    getAdminComments, adminDeleteComment,
} from '../api'

export default function Admin() {
    const [stats, setStats] = useState(null)
    const [users, setUsers] = useState([])
    const [posts, setPosts] = useState([])
    const [comments, setComments] = useState([])
    const [tab, setTab] = useState('stats')

    const [resetUserId, setResetUserId] = useState(null)
    const [resetPassword, setResetPassword] = useState('')
    const [resetMsg, setResetMsg] = useState('')

    useEffect(() => {
        getAdminStats().then(function(data) { setStats(data) })
        getAdminUsers().then(function(data) { setUsers(data) })
        getAdminPosts().then(function(data) { setPosts(data) })
        getAdminComments().then(function(data) { setComments(data) })
    }, [])

    async function handleBan(userId) {
        const data = await toggleBan(userId)
        setUsers(function(prev) {
            return prev.map(function(u) {
                if (u.id === userId) return { ...u, is_banned: data.is_banned }
                return u
            })
        })
    }

    async function handleResetPassword(e) {
        e.preventDefault()
        setResetMsg('')
        const data = await adminResetPassword(resetUserId, resetPassword)
        if (data.error) {
            setResetMsg('Ошибка: ' + data.error)
        } else {
            setResetMsg('Пароль изменён')
            setResetPassword('')
            setTimeout(function() {
                setResetUserId(null)
                setResetMsg('')
            }, 1500)
        }
    }

    async function handleDeletePost(postId) {
        if (!window.confirm('Удалить пост?')) return
        await deletePost(postId)
        setPosts(function(prev) {
            return prev.map(function(p) {
                if (p.id === postId) return { ...p, is_deleted: true }
                return p
            })
        })
    }

    async function handleDeleteComment(commentId) {
        if (!window.confirm('Удалить комментарий?')) return
        await adminDeleteComment(commentId)
        setComments(function(prev) {
            return prev.filter(function(c) { return c.id !== commentId })
        })
    }

    const tabs = [
        { key: 'stats', label: 'Статистика' },
        { key: 'users', label: 'Пользователи' },
        { key: 'posts', label: 'Публикации' },
        { key: 'comments', label: 'Комментарии' },
    ]

    return (
        <>
            <h4 className="mb-4">Панель администратора</h4>

            <ul className="nav nav-tabs mb-4">
                {tabs.map(function(t) {
                    return (
                        <li key={t.key} className="nav-item">
                            <button
                                className={'nav-link' + (tab === t.key ? ' active' : '')}
                                onClick={function() { setTab(t.key) }}
                            >
                                {t.label}
                            </button>
                        </li>
                    )
                })}
            </ul>

            {tab === 'stats' && stats && (
                <div className="row g-3">
                    {[
                        { label: 'Пользователей', value: stats.users },
                        { label: 'Публикаций', value: stats.posts },
                        { label: 'Комментариев', value: stats.comments },
                        { label: 'Лайков', value: stats.likes },
                    ].map(function(item) {
                        return (
                            <div key={item.label} className="col-6 col-md-3">
                                <div className="card text-center p-3">
                                    <div style={{ fontSize: '32px', fontWeight: 'bold' }}>{item.value}</div>
                                    <div className="text-muted">{item.label}</div>
                                </div>
                            </div>
                        )
                    })}
                </div>
            )}

            {tab === 'users' && (
                <>
                    {resetUserId && (
                        <div className="card p-3 mb-3" style={{ maxWidth: '400px' }}>
                            <h6 className="mb-2">Смена пароля</h6>
                            {resetMsg && (
                                <div className={'alert py-1 ' + (resetMsg.startsWith('Ошибка') ? 'alert-danger' : 'alert-success')}>
                                    {resetMsg}
                                </div>
                            )}
                            <form onSubmit={handleResetPassword} className="d-flex gap-2">
                                <input
                                    type="password"
                                    className="form-control form-control-sm"
                                    placeholder="Новый пароль (мин. 6 симв.)"
                                    value={resetPassword}
                                    onChange={function(e) { setResetPassword(e.target.value) }}
                                    required
                                    minLength="6"
                                />
                                <button type="submit" className="btn btn-sm btn-dark">OK</button>
                                <button type="button" className="btn btn-sm btn-outline-secondary"
                                    onClick={function() { setResetUserId(null); setResetMsg('') }}>
                                    Отмена
                                </button>
                            </form>
                        </div>
                    )}
                    <div className="table-responsive">
                        <table className="table table-bordered table-sm">
                            <thead className="table-light">
                                <tr>
                                    <th>ID</th>
                                    <th>Имя</th>
                                    <th>Email</th>
                                    <th>Статус</th>
                                    <th>Действия</th>
                                </tr>
                            </thead>
                            <tbody>
                                {users.map(function(u) {
                                    return (
                                        <tr key={u.id} className={u.is_banned ? 'table-danger' : ''}>
                                            <td>{u.id}</td>
                                            <td>
                                                {u.username}
                                                {u.is_staff && <span className="badge bg-dark ms-1">admin</span>}
                                            </td>
                                            <td>{u.email}</td>
                                            <td>{u.is_banned ? 'Заблокирован' : 'Активен'}</td>
                                            <td>
                                                <div className="d-flex gap-1">
                                                    {!u.is_staff && (
                                                        <button
                                                            className={'btn btn-sm ' + (u.is_banned ? 'btn-success' : 'btn-danger')}
                                                            onClick={function() { handleBan(u.id) }}
                                                        >
                                                            {u.is_banned ? 'Разбанить' : 'Блок'}
                                                        </button>
                                                    )}
                                                    <button
                                                        className="btn btn-sm btn-outline-secondary"
                                                        onClick={function() { setResetUserId(u.id); setResetMsg('') }}
                                                    >
                                                        Пароль
                                                    </button>
                                                </div>
                                            </td>
                                        </tr>
                                    )
                                })}
                            </tbody>
                        </table>
                    </div>
                </>
            )}

            {tab === 'posts' && (
                <div className="table-responsive">
                    <table className="table table-bordered table-sm">
                        <thead className="table-light">
                            <tr>
                                <th>ID</th>
                                <th>Название</th>
                                <th>Автор</th>
                                <th>Дата</th>
                                <th>Статус</th>
                                <th></th>
                            </tr>
                        </thead>
                        <tbody>
                            {posts.map(function(p) {
                                return (
                                    <tr key={p.id} className={p.is_deleted ? 'table-secondary' : ''}>
                                        <td>{p.id}</td>
                                        <td>{p.title}</td>
                                        <td>{p.author}</td>
                                        <td>{new Date(p.created_at).toLocaleDateString('ru')}</td>
                                        <td>{p.is_deleted ? 'Удалён' : 'Активен'}</td>
                                        <td>
                                            {!p.is_deleted && (
                                                <button
                                                    className="btn btn-sm btn-danger"
                                                    onClick={function() { handleDeletePost(p.id) }}
                                                >
                                                    Удалить
                                                </button>
                                            )}
                                        </td>
                                    </tr>
                                )
                            })}
                        </tbody>
                    </table>
                </div>
            )}

            {tab === 'comments' && (
                <div className="table-responsive">
                    <table className="table table-bordered table-sm">
                        <thead className="table-light">
                            <tr>
                                <th>ID</th>
                                <th>Текст</th>
                                <th>Автор</th>
                                <th>Публикация</th>
                                <th>Дата</th>
                                <th></th>
                            </tr>
                        </thead>
                        <tbody>
                            {comments.map(function(c) {
                                return (
                                    <tr key={c.id}>
                                        <td>{c.id}</td>
                                        <td style={{ maxWidth: '300px' }}>
                                            <span style={{ wordBreak: 'break-word' }}>
                                                {c.text.length > 80 ? c.text.slice(0, 80) + '...' : c.text}
                                            </span>
                                        </td>
                                        <td>{c.author}</td>
                                        <td>
                                            <a href={'/post/' + c.post_id} target="_blank" rel="noreferrer">
                                                {c.post_title.length > 30 ? c.post_title.slice(0, 30) + '...' : c.post_title}
                                            </a>
                                        </td>
                                        <td>{new Date(c.created_at).toLocaleDateString('ru')}</td>
                                        <td>
                                            <button
                                                className="btn btn-sm btn-danger"
                                                onClick={function() { handleDeleteComment(c.id) }}
                                            >
                                                Удалить
                                            </button>
                                        </td>
                                    </tr>
                                )
                            })}
                            {comments.length === 0 && (
                                <tr>
                                    <td colSpan="6" className="text-center text-muted">Комментариев нет</td>
                                </tr>
                            )}
                        </tbody>
                    </table>
                </div>
            )}
        </>
    )
}
