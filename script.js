// --- Local Storage Chat History ---
function saveChatHistory() {
    const messages = Array.from(chatBox.querySelectorAll('.message')).map(msg => {
        const bubble = msg.querySelector('div');
        return {
            text: bubble ? bubble.innerHTML : '',
            sender: bubble ? bubble.className : ''
        };
    });
    localStorage.setItem('chatHistory', JSON.stringify(messages));
}


// --- DOM Elements ---
const prompts = document.getElementById('prompts');
const chatBox = document.getElementById('chatBox');
const chatList = document.getElementById('chatList');
const newChatBtn = document.getElementById('newChatBtn');
const chatHeader = document.getElementById('chatHeader');
const chatTitle = document.getElementById('chatTitle');
const deleteChatBtn = document.getElementById('deleteChatBtn');
const sidebarToggle = document.getElementById('sidebarToggle');
const sidebar = document.getElementById('sidebar');
const mainArea = document.getElementById('mainArea');
const placeholder = document.getElementById('placeholder');
const sendBtn = document.getElementById('sendBtn');

// --- Chat Data Model ---
let chats = JSON.parse(localStorage.getItem('chats') || '[]');
let currentChatId = null;

function saveChats() {
    localStorage.setItem('chats', JSON.stringify(chats));
}

function renderChatList() {
    chatList.innerHTML = '';
    if (!chats.length) {
        const empty = document.createElement('li');
        empty.className = 'chat-item';
        empty.innerHTML = '<span class="chat-title-text">No previous chats</span>';
        chatList.appendChild(empty);
        return;
    }
    chats.forEach(chat => {
        const li = document.createElement('li');
        li.className = 'chat-item' + (chat.id === currentChatId ? ' selected' : '');
        li.onclick = () => selectChat(chat.id);
        const titleSpan = document.createElement('span');
        titleSpan.className = 'chat-title-text';
        titleSpan.textContent = chat.title;
        const delBtn = document.createElement('button');
        delBtn.className = 'chat-delete-btn';
        delBtn.title = 'Delete Chat';
        delBtn.innerHTML = '&#128465;';
        delBtn.onclick = (e) => {
            e.stopPropagation();
            deleteChat(chat.id);
        };
        li.appendChild(titleSpan);
        li.appendChild(delBtn);
        chatList.appendChild(li);
    });
}

function selectChat(id) {
    currentChatId = id;
    const chat = chats.find(c => c.id === id);
    if (!chat) return;
    chatTitle.textContent = chat.title;
    deleteChatBtn.style.display = '';
    placeholder.style.display = 'none';
    chatBox.style.display = '';
    renderMessages(chat);
}

function renderMessages(chat) {
    chatBox.innerHTML = '';
    (chat.messages || []).forEach(msg => {
        appendMessage(msg.text, msg.sender, false);
    });
    chatBox.scrollTop = chatBox.scrollHeight;
}

function appendMessage(text, sender, save = true) {
    const msgDiv = document.createElement('div');
    msgDiv.className = 'message';
    const bubble = document.createElement('div');
    bubble.className = sender;
    let icon = sender === 'ai' ? '🤖' : '🧑';
    let formatted = text
        .replace(/```([\s\S]*?)```/g, '<pre class="bg-light p-2 rounded">$1</pre>')
        .replace(/\n/g, '<br>');
    bubble.innerHTML = `<span style=\"margin-right:8px;vertical-align:middle;\">${icon}</span> <span>${formatted}</span>`;
    msgDiv.appendChild(bubble);
    chatBox.appendChild(msgDiv);
    chatBox.scrollTop = chatBox.scrollHeight;
    if (save && currentChatId) {
        const chat = chats.find(c => c.id === currentChatId);
        if (chat) {
            chat.messages.push({ text, sender });
            saveChats();
        }
    }
}

function createNewChat() {
    const id = 'chat_' + Date.now();
    const title = 'New Chat ' + (chats.length + 1);
    const chat = { id, title, messages: [] };
    chats.push(chat);
    saveChats();
    renderChatList();
    selectChat(id);
}

function deleteChat(id) {
    const idx = chats.findIndex(c => c.id === id);
    if (idx !== -1) {
        chats.splice(idx, 1);
        saveChats();
        if (currentChatId === id) {
            currentChatId = null;
            showPlaceholder();
        }
        renderChatList();
    }
}

function showPlaceholder() {
    chatTitle.textContent = 'TOBI AI Chat App';
    deleteChatBtn.style.display = 'none';
    chatBox.style.display = 'none';
    placeholder.style.display = '';
}

// Sidebar toggle for mobile
sidebarToggle.onclick = function () {
    sidebar.classList.toggle('collapsed');
};

// New Chat button
newChatBtn.onclick = function () {
    createNewChat();
};

// Delete chat button in header
deleteChatBtn.onclick = function () {
    if (currentChatId) {
        if (confirm('Delete this chat?')) {
            deleteChat(currentChatId);
        }
    }
};

// Send message
sendBtn.onclick = function () {
    if (!currentChatId) {
        createNewChat();
    }
    getGeminiResponse();
};
prompts.addEventListener('keydown', function (e) {
    if (e.key === 'Enter') sendBtn.click();
});

// --- AI Thinking ---
let thinkingMsgDiv = null;
function showThinking() {
    thinkingMsgDiv = document.createElement('div');
    thinkingMsgDiv.className = 'message';
    const bubble = document.createElement('div');
    bubble.className = 'ai';
    bubble.innerHTML = '<span style="margin-right:8px;vertical-align:middle;">🤖</span> <span><em>AI is thinking<span id="dots">...</span></em></span>';
    thinkingMsgDiv.appendChild(bubble);
    chatBox.appendChild(thinkingMsgDiv);
    chatBox.scrollTop = chatBox.scrollHeight;
}
function hideThinking() {
    if (thinkingMsgDiv && thinkingMsgDiv.parentNode) {
        thinkingMsgDiv.parentNode.removeChild(thinkingMsgDiv);
        thinkingMsgDiv = null;
    }
}

// --- Gemini Response ---
async function getGeminiResponse() {
    const myKey = "AIzaSyAl1M6AMHZDMsZlBb3MvRMeC1r2TFiuZk0";
    const url = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-pro:generateContent?key=${myKey}`;
    const userText = prompts.value.trim();
    if (!userText) return;
    appendMessage(userText, 'user');
    prompts.value = '';
    showThinking();
    let aiText = "";
    try {
        const response = await fetch(url, {
            method: "POST",
            headers: { "content-Type": "application/json" },
            body: JSON.stringify({
                contents: [{ parts: [{ text: userText }] }]
            })
        });
        const data = await response.json();
        aiText = data.candidates?.[0]?.content?.parts?.[0]?.text || getMockResponse(userText);
    } catch (err) {
        aiText = getMockResponse(userText);
    }
    setTimeout(() => {
        hideThinking();
        appendMessage(aiText, 'ai');
    }, 600);
}

function getMockResponse(userText) {
    const lower = userText.toLowerCase();
    if (lower.includes("hello") || lower.includes("hi")) {
        return "Hello! How can I assist you today?";
    }
    if (lower.includes("your name")) {
        return "My name is GitHub Copilot, your AI assistant.";
    }
    if (lower.includes("who are you")) {
        return "I'm an AI created to help you with coding and questions!";
    }
    if (lower.includes("thank you") || lower.includes("thanks")) {
        return "You're welcome! If you need anything else, just ask.";
    }
    if (lower.includes("joke")) {
        return "Why do programmers prefer dark mode? Because light attracts bugs!";
    }
    return "I'm here to help! Ask me anything about coding, AI, or more.";
}

// --- Initial Render ---
window.addEventListener('DOMContentLoaded', function () {
    renderChatList();
    if (chats.length) {
        selectChat(chats[chats.length - 1].id);
    } else {
        showPlaceholder();
    }
});