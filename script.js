// ===============================
// TASKFLOW
// ===============================

let itemList = loadTasks();
let currentFilter = 'all';
let searchQuery = '';
let editingTaskId = null;
let draggedId = null;

// ===============================
// Load / Save
// ===============================

function loadTasks() {
    try {
        const stored = JSON.parse(localStorage.getItem('taskflow-items')) || [];
        // Older versions of this app saved tasks without id/priority/completed.
        // Fill in sensible defaults so old data doesn't crash the new UI.
        return stored.map((task) => ({
            id: task.id ?? generateId(),
            name: task.name ?? '',
            dueDate: task.dueDate ?? '',
            priority: task.priority ?? 'medium',
            completed: task.completed ?? false
        }));
    } catch (err) {
        console.error('Could not read saved tasks, starting fresh.', err);
        return [];
    }
}

function saveTasks() {
    localStorage.setItem('taskflow-items', JSON.stringify(itemList));
}

function generateId() {
    return `${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
}

function escapeHtml(str) {
    const div = document.createElement('div');
    div.textContent = str;
    return div.innerHTML;
}

// ===============================
// Display Tasks
// ===============================

function getFilteredList() {
    return itemList.filter((task) => {
        const matchesSearch = task.name.toLowerCase().includes(searchQuery);
        const matchesFilter =
            currentFilter === 'all' ||
            (currentFilter === 'pending' && !task.completed) ||
            (currentFilter === 'completed' && task.completed);
        return matchesSearch && matchesFilter;
    });
}

function displayList() {

    const listElement = document.querySelector('.js-item-list');
    const visibleList = getFilteredList();

    if (itemList.length === 0) {
        listElement.innerHTML = `
            <div class="empty-state">
                <h3>No tasks yet</h3>
                <p>Create your first task and start being productive.</p>
            </div>
        `;
        updateStats();
        return;
    }

    if (visibleList.length === 0) {
        listElement.innerHTML = `
            <div class="empty-state">
                <h3>No matching tasks</h3>
                <p>Try a different search term or filter.</p>
            </div>
        `;
        updateStats();
        return;
    }

    let itemListHTML = '';

    visibleList.forEach((task) => {

        const { id, name, dueDate, priority, completed } = task;

        itemListHTML += `
            <div class="todo-item ${completed ? 'completed' : ''}" draggable="true" data-id="${id}">

                <div class="checkbox-wrap">
                    <input
                        type="checkbox"
                        class="complete-checkbox"
                        ${completed ? 'checked' : ''}
                        onchange="toggleComplete('${id}')"
                        aria-label="Mark task complete" />
                </div>

                <div class="task-content">
                    <div class="task-name">${escapeHtml(name)}</div>
                    <div class="task-meta">
                        <span class="task-date">${formatDate(dueDate)}</span>
                        ${getDueBadge(dueDate, completed)}
                        ${getPriorityBadge(priority)}
                    </div>
                </div>

                <div class="task-actions">
                    <button class="icon-btn" onclick="openEditModal('${id}')" aria-label="Edit task" title="Edit">✎</button>
                    <button class="icon-btn danger" onclick="removeTask('${id}')" aria-label="Delete task" title="Delete">🗑</button>
                </div>

                <span class="drag-handle" aria-hidden="true">⠿⠿</span>

            </div>
        `;
    });

    listElement.innerHTML = itemListHTML;

    updateStats();
}

// ===============================
// Badges
// ===============================

function getDueBadge(dueDate, completed) {
    if (!dueDate || completed) return '';

    const due = new Date(dueDate);
    const now = new Date();

    if (due.toDateString() === now.toDateString()) {
        return `<span class="badge badge-today">Due Today</span>`;
    }
    if (due < now) {
        return `<span class="badge badge-overdue">Overdue</span>`;
    }
    return '';
}

function getPriorityBadge(priority) {
    const safePriority = priority || 'medium';
    const label = safePriority.charAt(0).toUpperCase() + safePriority.slice(1);
}

// ===============================
// Add Task
// ===============================

document.querySelector('.js-add-item').addEventListener('click', addTask);

// Press Enter in the task name or due-date field only (not anywhere on the page)
['.js-name-input', '.js-due-date'].forEach((selector) => {
    document.querySelector(selector).addEventListener('keydown', (event) => {
        if (event.key === 'Enter') {
            event.preventDefault();
            addTask();
        }
    });
});

function addTask() {

    const inputElement = document.querySelector('.js-name-input');
    const dateInputElement = document.querySelector('.js-due-date');
    const priorityElement = document.querySelector('.js-priority');

    const name = inputElement.value.trim();
    const dueDate = dateInputElement.value;
    const priority = priorityElement.value;

    if (name === '') {
        alert('Please enter a task.');
        inputElement.focus();
        return;
    }

    itemList.push({
        id: generateId(),
        name,
        dueDate,
        priority,
        completed: false
    });

    saveTasks();

    inputElement.value = '';
    dateInputElement.value = '';
    priorityElement.value = 'medium';

    displayList();
    inputElement.focus();
}

// ===============================
// Complete / Delete Task
// ===============================

function toggleComplete(id) {
    const task = itemList.find((t) => String(t.id) === String(id));
    if (!task) return;
    task.completed = !task.completed;
    saveTasks();
    displayList();
}

function removeTask(id) {
    itemList = itemList.filter((t) => String(t.id) !== String(id));
    saveTasks();
    displayList();
}

// ===============================
// Edit Modal
// ===============================

const modalOverlay = document.querySelector('.js-modal-overlay');

function openEditModal(id) {
    const task = itemList.find((t) => String(t.id) === String(id));
    if (!task) return;

    editingTaskId = id;

    document.querySelector('.js-edit-task-input').value = task.name;
    document.querySelector('.js-edit-due-date').value = task.dueDate || '';
    document.querySelector('.js-edit-priority').value = task.priority;

    modalOverlay.hidden = false;
    requestAnimationFrame(() => modalOverlay.classList.add('open'));
}

function closeEditModal() {
    modalOverlay.classList.remove('open');
    setTimeout(() => { modalOverlay.hidden = true; }, 200);
    editingTaskId = null;
}

document.querySelector('.js-modal-save').addEventListener('click', () => {
    if (editingTaskId === null) return;

    const task = itemList.find((t) => String(t.id) === String(editingTaskId));
    if (!task) return;

    const name = document.querySelector('.js-edit-task-input').value.trim();
    if (name === '') {
        alert('Please enter a task.');
        return;
    }

    task.name = name;
    task.dueDate = document.querySelector('.js-edit-due-date').value;
    task.priority = document.querySelector('.js-edit-priority').value;

    saveTasks();
    closeEditModal();
    displayList();
});

document.querySelector('.js-modal-cancel').addEventListener('click', closeEditModal);
document.querySelector('.js-modal-close').addEventListener('click', closeEditModal);

modalOverlay.addEventListener('click', (event) => {
    if (event.target === modalOverlay) closeEditModal();
});

document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && !modalOverlay.hidden) closeEditModal();
});

// ===============================
// Search & Filter
// ===============================

document.querySelector('.js-search-input').addEventListener('input', (event) => {
    searchQuery = event.target.value.trim().toLowerCase();
    displayList();
});

document.querySelectorAll('.filter-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
        document.querySelectorAll('.filter-btn').forEach((b) => b.classList.remove('active'));
        btn.classList.add('active');
        currentFilter = btn.dataset.filter;
        displayList();
    });
});

// ===============================
// Drag & Drop Reordering
// ===============================

const listContainer = document.querySelector('.js-item-list');

listContainer.addEventListener('dragstart', (event) => {
    const item = event.target.closest('.todo-item');
    if (!item) return;
    draggedId = item.dataset.id;
    item.classList.add('dragging');
});

listContainer.addEventListener('dragend', (event) => {
    const item = event.target.closest('.todo-item');
    if (item) item.classList.remove('dragging');
    document.querySelectorAll('.todo-item.drag-over').forEach((el) => el.classList.remove('drag-over'));
    draggedId = null;
});

listContainer.addEventListener('dragover', (event) => {
    event.preventDefault();
    const item = event.target.closest('.todo-item');
    if (!item || item.dataset.id === draggedId) return;
    document.querySelectorAll('.todo-item.drag-over').forEach((el) => el.classList.remove('drag-over'));
    item.classList.add('drag-over');
});

listContainer.addEventListener('drop', (event) => {
    event.preventDefault();
    const targetItem = event.target.closest('.todo-item');
    if (!targetItem || !draggedId) return;

    const targetId = targetItem.dataset.id;
    if (targetId === draggedId) return;

    const fromIndex = itemList.findIndex((t) => String(t.id) === draggedId);
    const toIndex = itemList.findIndex((t) => String(t.id) === targetId);
    if (fromIndex === -1 || toIndex === -1) return;

    const [moved] = itemList.splice(fromIndex, 1);
    itemList.splice(toIndex, 0, moved);

    saveTasks();
    displayList();
});

// ===============================
// Theme Toggle
// ===============================

const themeToggleBtn = document.querySelector('.js-theme-toggle');
const themeIcon = document.querySelector('.js-theme-icon');

function applyTheme(theme) {
    if (theme === 'dark') {
        document.documentElement.setAttribute('data-theme', 'dark');
        themeIcon.textContent = '☀️';
    } else {
        document.documentElement.removeAttribute('data-theme');
        themeIcon.textContent = '🌙';
    }
}

applyTheme(localStorage.getItem('taskflow-theme') || 'light');

themeToggleBtn.addEventListener('click', () => {
    const isDark = document.documentElement.getAttribute('data-theme') === 'dark';
    const newTheme = isDark ? 'light' : 'dark';
    applyTheme(newTheme);
    localStorage.setItem('taskflow-theme', newTheme);
});

// ===============================
// Statistics & Progress
// ===============================

function updateStats() {

    const total = itemList.length;
    const completed = itemList.filter((t) => t.completed).length;
    const pending = total - completed;
    const percent = total === 0 ? 0 : Math.round((completed / total) * 100);

    document.querySelector('.js-total-tasks').textContent = total;
    document.querySelector('.js-pending-tasks').textContent = pending;
    document.querySelector('.js-completed-tasks').textContent = completed;

    document.querySelector('.js-progress-text').textContent = `${completed} of ${total} tasks completed`;
    document.querySelector('.js-progress-fill').style.width = `${percent}%`;
    document.querySelector('.js-progress-percent').textContent = `${percent}%`;
}

// ===============================
// Format Date
// ===============================

function formatDate(date) {

    if (!date) return 'No Due Date';

    const options = {
        weekday: 'short',
        day: 'numeric',
        month: 'short',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit'
    };

    return new Date(date).toLocaleString('en-ZA', options);
}

// ===============================
// Init
// ===============================

displayList();