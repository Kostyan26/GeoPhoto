import { useEffect, useState } from 'react'
import { useParams, Link } from 'react-router-dom'
import { getProfile, updateProfile } from '../api'
import { useAuth } from '../context/AuthContext'

export default function Profile() {
    const { id } = useParams()
    const { user } = useAuth()

    const [profile, setProfile] = useState(null)
    const [editing, setEditing] = useState(false)
    const [bio, setBio] = useState('')
    const [avatarFile, setAvatarFile] = useState(null)
    const [error, setError] = useState('')

    useEffect(() => {
        getProfile(id).then(function(data) {
            setProfile(data)
            setBio(data.bio || '')
        })
    }, [id])

    async function handleSave(e) {
        e.preventDefault()
        setError('')
        const formData = new FormData()
        formData.append('bio', bio)
        if (avatarFile) {
            formData.append('avatar', avatarFile)
        }
        const data = await updateProfile(formData)
        if (data.error) {
            setError(data.error)
            return
        }
        setProfile(function(prev) {
            return { ...prev, bio: data.bio, avatar: data.avatar }
        })
        setEditing(false)
    }

    if (!profile) return <div className="text-center mt-5">Загрузка...</div>

    const isOwn = user && user.id === parseInt(id)

    return (
        <>
            <div className="row mb-4">
                <div className="col-md-3 text-center">
                    {profile.avatar ? (
                        <img
                            src={'/uploads/' + profile.avatar}
                            alt="Аватар"
                            className="rounded-circle mb-2"
                            style={{ width: '120px', height: '120px', objectFit: 'cover' }}
                        />
                    ) : (
                        <div
                            className="rounded-circle bg-secondary d-inline-flex align-items-center justify-content-center mb-2"
                            style={{ width: '120px', height: '120px', fontSize: '48px', color: '#fff' }}
                        >
                            {profile.username[0].toUpperCase()}
                        </div>
                    )}
                    <h5 className="mb-0">{profile.username}</h5>
                    <div className="text-muted small">
                        Участник с {new Date(profile.created_at).toLocaleDateString('ru')}
                    </div>
                </div>
                <div className="col-md-9">
                    {!editing ? (
                        <>
                            <p className="mb-2">{profile.bio || 'Описание не заполнено.'}</p>
                            {isOwn && (
                                <button className="btn btn-outline-secondary btn-sm" onClick={function() { setEditing(true) }}>
                                    Редактировать профиль
                                </button>
                            )}
                        </>
                    ) : (
                        <form onSubmit={handleSave}>
                            {error && <div className="alert alert-danger py-2">{error}</div>}
                            <div className="mb-3">
                                <label className="form-label">Описание профиля</label>
                                <textarea
                                    className="form-control"
                                    rows="3"
                                    value={bio}
                                    onChange={function(e) { setBio(e.target.value) }}
                                />
                            </div>
                            <div className="mb-3">
                                <label className="form-label">Аватар</label>
                                <input
                                    type="file"
                                    className="form-control"
                                    accept="image/*"
                                    onChange={function(e) { setAvatarFile(e.target.files[0]) }}
                                />
                            </div>
                            <button type="submit" className="btn btn-dark btn-sm me-2">Сохранить</button>
                            <button type="button" className="btn btn-outline-secondary btn-sm" onClick={function() { setEditing(false) }}>
                                Отмена
                            </button>
                        </form>
                    )}
                </div>
            </div>

            <h5 className="mb-3">Публикации ({(profile.posts || []).length})</h5>
            <div className="row g-3">
                {(profile.posts || []).map(function(post) {
                    return (
                        <div key={post.id} className="col-md-4">
                            <Link to={'/post/' + post.id} className="text-decoration-none text-dark">
                                <div className="card h-100">
                                    {post.cover ? (
                                        <img
                                            src={'/uploads/' + post.cover}
                                            className="card-img-top"
                                            style={{ height: '160px', objectFit: 'cover' }}
                                            alt={post.title}
                                        />
                                    ) : (
                                        <div
                                            className="card-img-top bg-light d-flex align-items-center justify-content-center"
                                            style={{ height: '160px' }}
                                        >
                                            <span className="text-muted">Нет фото</span>
                                        </div>
                                    )}
                                    <div className="card-body py-2">
                                        <p className="card-text mb-0 fw-semibold">{post.title}</p>
                                        <small className="text-muted">
                                            {new Date(post.created_at).toLocaleDateString('ru')}
                                        </small>
                                    </div>
                                </div>
                            </Link>
                        </div>
                    )
                })}
                {(profile.posts || []).length === 0 && (
                    <p className="text-muted">Публикаций пока нет.</p>
                )}
            </div>
        </>
    )
}
