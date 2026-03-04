const API_URL = 'http://localhost:5000/api';

// Utility to get auth headers
function getAuthHeaders() {
  const token = localStorage.getItem('token');
  return {
    'Content-Type': 'application/json',
    'Authorization': `Bearer ${token}`
  };
}

// Global Auth State Check
function checkAuth() {
  const token = localStorage.getItem('token');
  const publicPages = ['/login.html', '/register.html'];
  const path = window.location.pathname;
  const isPublicPage = publicPages.some(page => path.includes(page));

  if (!token && !isPublicPage) {
    window.location.href = 'login.html';
  } else if (token && isPublicPage) {
    window.location.href = 'index.html';
  }
}

// User Actions
async function loginUser(email, password) {
  const res = await fetch(`${API_URL}/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, password })
  });
  const data = await res.json();
  if (res.ok) {
    localStorage.setItem('token', data.token);
    localStorage.setItem('user', JSON.stringify(data));
    window.location.href = 'index.html';
  } else {
    alert(data.message);
  }
}

async function registerUser(username, email, password) {
  const res = await fetch(`${API_URL}/auth/register`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ username, email, password })
  });
  const data = await res.json();
  if (res.ok) {
    localStorage.setItem('token', data.token);
    localStorage.setItem('user', JSON.stringify(data));
    window.location.href = 'index.html';
  } else {
    alert(data.message);
  }
}

function logoutUser() {
  localStorage.removeItem('token');
  localStorage.removeItem('user');
  window.location.href = 'login.html';
}

// Post Actions
async function getPosts() {
  const res = await fetch(`${API_URL}/posts`);
  return await res.json();
}

async function createPost(content, image = '') {
  const res = await fetch(`${API_URL}/posts`, {
    method: 'POST',
    headers: getAuthHeaders(),
    body: JSON.stringify({ content, image })
  });
  return await res.json();
}

async function likePost(postId) {
  const res = await fetch(`${API_URL}/posts/like/${postId}`, {
    method: 'PUT',
    headers: getAuthHeaders()
  });
  return await res.json();
}

// Comment Actions
async function getComments(postId) {
  const res = await fetch(`${API_URL}/comments/post/${postId}`);
  return await res.json();
}

async function addComment(postId, text) {
  const res = await fetch(`${API_URL}/comments/${postId}`, {
    method: 'POST',
    headers: getAuthHeaders(),
    body: JSON.stringify({ text })
  });
  return await res.json();
}

// User Profile Actions
async function getUserProfile(userId) {
  const res = await fetch(`${API_URL}/users/${userId}`);
  return await res.json();
}

async function searchUsers(query) {
  const res = await fetch(`${API_URL}/users/search?q=${query}`);
  return await res.json();
}

async function updateUserProfile(userId, data) {
  const res = await fetch(`${API_URL}/users/${userId}`, {
    method: 'PUT',
    headers: getAuthHeaders(),
    body: JSON.stringify(data)
  });
  return await res.json();
}

// Utility for file to base64
function fileToBase64(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.readAsDataURL(file);
    reader.onload = () => resolve(reader.result);
    reader.onerror = error => reject(error);
  });
}

// Run auth check on load if it's an HTML page
document.addEventListener('DOMContentLoaded', () => {
    if(window.location.pathname.endsWith('.html')) {
        checkAuth();
        setupNavbar();
    }
});

function setupNavbar() {
    const navLinks = document.getElementById('nav-links');
    if(!navLinks) return;
    
    const user = JSON.parse(localStorage.getItem('user'));
    
    if(user) {
        navLinks.innerHTML = `
            <a href="index.html">Feed</a>
            <a href="profile.html?id=${user._id}">Profile</a>
            <a href="#" onclick="logoutUser()">Logout</a>
        `;
    }
}
