function getToken() {
    return localStorage.getItem('token')
}

function authHeaders() {
    const token = getToken()
    if (token) {
        return { Authorization: 'Bearer ' + token }
    }
    return {}
}

export async function apiLogin(username, password) {
    const resp = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username, password }),
    })
    return resp.json()
}

export async function apiRegister(username, email, password) {
    const resp = await fetch('/api/auth/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username, email, password }),
    })
    return resp.json()
}

export async function getMarkers(params) {
    let url = '/api/markers?'
    if (params.category) url += 'category=' + params.category + '&'
    if (params.minLikes) url += 'min_likes=' + params.minLikes + '&'
    if (params.tag) url += 'tag=' + params.tag + '&'
    if (params.search) url += 'search=' + encodeURIComponent(params.search) + '&'
    const resp = await fetch(url)
    return resp.json()
}

export async function getCategories() {
    const resp = await fetch('/api/categories')
    return resp.json()
}

export async function getTags() {
    const resp = await fetch('/api/tags')
    return resp.json()
}

export async function createTag(name) {
    const resp = await fetch('/api/tags', {
        method: 'POST',
        headers: { ...authHeaders(), 'Content-Type': 'application/json' },
        body: JSON.stringify({ name }),
    })
    return resp.json()
}

export async function getPost(id) {
    const resp = await fetch('/api/posts/' + id, {
        headers: authHeaders(),
    })
    return resp.json()
}

export async function createPost(formData) {
    const resp = await fetch('/api/posts', {
        method: 'POST',
        headers: authHeaders(),
        body: formData,
    })
    return resp.json()
}

export async function updatePost(id, data) {
    const resp = await fetch('/api/posts/' + id, {
        method: 'PUT',
        headers: { ...authHeaders(), 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
    })
    return resp.json()
}

export async function deletePost(id) {
    const resp = await fetch('/api/posts/' + id, {
        method: 'DELETE',
        headers: { ...authHeaders(), 'Content-Type': 'application/json' },
    })
    return resp.json()
}

export async function toggleLike(postId) {
    const resp = await fetch('/api/posts/' + postId + '/like', {
        method: 'POST',
        headers: { ...authHeaders(), 'Content-Type': 'application/json' },
    })
    return resp.json()
}

export async function getComments(postId) {
    const resp = await fetch('/api/posts/' + postId + '/comments')
    return resp.json()
}

export async function addComment(postId, text, parentId) {
    const resp = await fetch('/api/posts/' + postId + '/comments', {
        method: 'POST',
        headers: { ...authHeaders(), 'Content-Type': 'application/json' },
        body: JSON.stringify({ text, parent_id: parentId || null }),
    })
    return resp.json()
}

export async function deleteComment(id) {
    const resp = await fetch('/api/comments/' + id, {
        method: 'DELETE',
        headers: { ...authHeaders(), 'Content-Type': 'application/json' },
    })
    return resp.json()
}

export async function getProfile(userId) {
    const resp = await fetch('/api/profile/' + userId)
    return resp.json()
}

export async function updateProfile(formData) {
    const resp = await fetch('/api/profile', {
        method: 'PUT',
        headers: authHeaders(),
        body: formData,
    })
    return resp.json()
}

export async function getAdminStats() {
    const resp = await fetch('/api/admin/stats', {
        headers: authHeaders(),
    })
    return resp.json()
}

export async function getAdminUsers() {
    const resp = await fetch('/api/admin/users', {
        headers: authHeaders(),
    })
    return resp.json()
}

export async function toggleBan(userId) {
    const resp = await fetch('/api/admin/users/' + userId + '/ban', {
        method: 'POST',
        headers: { ...authHeaders(), 'Content-Type': 'application/json' },
    })
    return resp.json()
}

export async function getAdminPosts() {
    const resp = await fetch('/api/admin/posts', {
        headers: authHeaders(),
    })
    return resp.json()
}

export async function getAdminComments() {
    const resp = await fetch('/api/admin/comments', {
        headers: authHeaders(),
    })
    return resp.json()
}

export async function adminDeleteComment(id) {
    const resp = await fetch('/api/admin/comments/' + id, {
        method: 'DELETE',
        headers: { ...authHeaders(), 'Content-Type': 'application/json' },
    })
    return resp.json()
}

export async function adminResetPassword(userId, newPassword) {
    const resp = await fetch('/api/admin/users/' + userId + '/reset-password', {
        method: 'POST',
        headers: { ...authHeaders(), 'Content-Type': 'application/json' },
        body: JSON.stringify({ new_password: newPassword }),
    })
    return resp.json()
}
