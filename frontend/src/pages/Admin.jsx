import { useEffect, useState } from 'react'
import { getAdminStats, getAdminUsers, toggleBan, getAdminPosts, deletePost } from '../api'

export default function Admin() {
    const [stats, setStats] = useState(null)
    const [users, setUsers] = useState([])
    const [posts, setPosts] = useState([])
    const [tab, setTab] = useState('stats')

    useEffect(() => {
        getAdminStats().then(function(data) { setStats(data) })
        getAdminUsers().then(function(data) { setUsers(data) })
        getAdminPosts().then(function(data) { setPosts(data) })
    }, [])

    async function handleBan(userId) {
        const data = await toggleBan(userId)
        setUsers(function(prev) {
            return prev.map(function(u) {
                if (u.id === userId) {
                    return { ...u, is_banned: data.is_banned }
                }
                return u
            })
        })
    }

    async function handleDeletePost(postId) {
        if (!window.confirm('Удалить пост?')) return
        await deletePost(postId)
        setPosts(function(prev) {
            return prev.map(function(p) {
                if (p.id === postId) {
                    return { ...p, is_deleted: true }
                }
                return p
            })
        })
    }

    return (
        <>
            <h4 className="mb-4">Панель администратора</h4>

            <ul className="nav nav-tabs mb-4">
                <li className="nav-item">
                    <button className={'nav-link' + (tab === 'stats' ? ' active' : '')} onClick={function() { setTab('stats') }}>
                        Статистика
                    </button>
                </li>
                <li className="nav-item">
                    <button className={'nav-link' + (tab === 'users' ? ' active' : '')} onClick={function() { setTab('users') }}>
                        Пользователи
                    </button>
                </li>
                <li className="nav-item">
                    <button className={'nav-link' + (tab === 'posts' ? ' active' : '')} onClick={function() { setTab('posts') }}>
                        Публикации
                    </button>
                </li>
            </ul>

            {tab === 'stats' && stats && (
                <div className="row g-3">
                    <div className="col-6 col-md-3">
                        <div className="card text-center p-3">
                            <div style={{ fontSize: '32px', fontWeight: 'bold' }}>{stats.users}</div>
                            <div className="text-muted">Пользователей</div>
                        </div>
                    </div>
                    <div className="col-6 col-md-3">
                        <div className="card text-center p-3">
                            <div style={{ fontSize: '32px', fontWeight: 'bold' }}>{stats.posts}</div>
                            <div className="text-muted">Публикаций</div>
                        </div>
                    </div>
                    <div className="col-6 col-md-3">
                        <div className="card text-center p-3">
                            <div style={{ fontSize: '32px', fontWeight: 'bold' }}>{stats.comments}</div>
                            <div className="text-muted">Комментариев</div>
                        </div>
                    </div>
                    <div className="col-6 col-md-3">
                        <div className="card text-center p-3">
                            <div style={{ fontSize: '32px', fontWeight: 'bold' }}>{stats.likes}</div>
                            <div className="text-muted">Лайков</div>
                        </div>
                    </div>
                </div>
            )}

            {tab === 'users' && (
                <div className="table-responsive">
                    <table className="table table-bordered">
                        <thead className="table-light">
                            <tr>
                                <th>ID</th>
                                <th>Имя</th>
                                <th>Email</th>
                                <th>Статус</th>
                                <th>Действие</th>
                            </tr>
                        </thead>
                        <tbody>
                            {users.map(function(u) {
                                return (
                                    <tr key={u.id} className={u.is_banned ? 'table-danger' : ''}>
                                        <td>{u.id}</td>
                                        <td>{u.username}{u.is_staff && <span className="badge bg-dark ms-1">admin</span>}</td>
                                        <td>{u.email}</td>
                                        <td>{u.is_banned ? 'Заблокирован' : 'Активен'}</td>
                                        <td>
                                            {!u.is_staff && (
                                                <button
                                                    className={'btn btn-sm ' + (u.is_banned ? 'btn-success' : 'btn-danger')}
                                                    onClick={function() { handleBan(u.id) }}
                                                >
                                                    {u.is_banned ? 'Разбанить' : 'Заблокировать'}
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

            {tab === 'posts' && (
                <div className="table-responsive">
                    <table className="table table-bordered">
                        <thead className="table-light">
                            <tr>
                                <th>ID</th>
                                <th>Название</th>
                                <th>Автор</th>
                                <th>Дата</th>
                                <th>Статус</th>
                                <th>Действие</th>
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
        </>
    )
}
