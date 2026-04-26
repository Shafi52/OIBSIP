// ===========================================
// script.js – TaskFlow To-Do App
// Author: Student Project (Shaik Shafi Ulla)
// ===========================================

// ---- DOM Element References ----
var taskTextInput = document.getElementById('task-text-input');
var priorityInput = document.getElementById('priority-input');
var dateInput = document.getElementById('date-input');
var addBtn = document.getElementById('add-btn');
var taskListEl = document.getElementById('task-list');
var emptyState = document.getElementById('empty-state');
var statTotal = document.getElementById('stat-total');
var statDone = document.getElementById('stat-done');
var progressFill = document.getElementById('progress-fill');
var appDateEl = document.getElementById('app-date');
var filterTabs = document.querySelectorAll('.filter-tab');
var clearDoneBtn = document.getElementById('clear-done-btn');

// ---- App State ----
var tasks = [];
var activeFilter = 'all';

// ---- Show current date in header ----
var today = new Date();
var dateFmt = { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' };
appDateEl.textContent = today.toLocaleDateString(undefined, dateFmt);

// ==========================================
// STORAGE – Load and Save
// ==========================================

function loadFromStorage() {
    var saved = localStorage.getItem('taskflow_data');
    if (saved) {
        try {
            tasks = JSON.parse(saved);
        } catch (e) {
            tasks = [];
        }
    }
}

function saveToStorage() {
    localStorage.setItem('taskflow_data', JSON.stringify(tasks));
}

// ==========================================
// RENDER – Draw the task list
// ==========================================

function renderAll() {
    // Clear current list
    taskListEl.innerHTML = '';

    // Pick tasks based on current filter
    var visible = getFilteredTasks();

    // Update header stats & progress bar
    updateStats();

    // Empty state visibility
    if (visible.length === 0) {
        emptyState.classList.add('visible');
    } else {
        emptyState.classList.remove('visible');
    }

    // Build each task row
    visible.forEach(function (task) {
        var listItem = buildTaskElement(task);
        taskListEl.appendChild(listItem);
    });
}

function getFilteredTasks() {
    if (activeFilter === 'pending') {
        return tasks.filter(function (t) { return !t.done; });
    }
    if (activeFilter === 'completed') {
        return tasks.filter(function (t) { return t.done; });
    }
    return tasks; // 'all'
}

function updateStats() {
    var total = tasks.length;
    var doneCount = tasks.filter(function (t) { return t.done; }).length;
    var percent = total === 0 ? 0 : Math.round((doneCount / total) * 100);

    statTotal.textContent = total + (total === 1 ? ' task' : ' tasks');
    statDone.textContent = doneCount + ' done';
    progressFill.style.width = percent + '%';
}

// ==========================================
// BUILD – Create task DOM element
// ==========================================

function buildTaskElement(task) {
    var li = document.createElement('li');
    li.className = 'task-item' + (task.done ? ' done-item' : '');
    li.setAttribute('data-id', task.id);
    li.setAttribute('role', 'listitem');

    // -- Check overdue --
    var dueLabelHtml = '';
    if (task.dueDate) {
        var dueDate = new Date(task.dueDate + 'T00:00:00');
        var isOverdue = !task.done && dueDate < today;
        var dueTxt = 'Due: ' + task.dueDate;
        dueLabelHtml = '<span class="due-label' + (isOverdue ? ' overdue' : '') + '">'
            + (isOverdue ? '⚠ ' : '📅 ') + dueTxt + '</span>';
    }

    li.innerHTML =
        '<input type="checkbox" class="task-checkbox" ' + (task.done ? 'checked' : '') + ' aria-label="Mark complete">' +
        '<div class="task-body">' +
        '<span class="task-title">' + escapeHtml(task.text) + '</span>' +
        '<input type="text" class="task-edit-field" value="' + escapeHtml(task.text) + '" maxlength="150">' +
        '<div class="task-meta">' +
        '<span class="priority-badge ' + task.priority + '">' + task.priority + '</span>' +
        dueLabelHtml +
        '</div>' +
        '</div>' +
        '<div class="task-actions">' +
        '<button class="task-btn edit-action">Edit</button>' +
        '<button class="task-btn save-action">Save</button>' +
        '<button class="task-btn del-action">Delete</button>' +
        '</div>';

    // -- Wire up events --
    var checkbox = li.querySelector('.task-checkbox');
    var editField = li.querySelector('.task-edit-field');
    var editAction = li.querySelector('.edit-action');
    var saveAction = li.querySelector('.save-action');
    var delAction = li.querySelector('.del-action');

    // Toggle done
    checkbox.addEventListener('change', function () {
        toggleDone(task.id);
    });

    // Start editing
    editAction.addEventListener('click', function () {
        li.classList.add('is-editing');
        editField.focus();
        editField.select();
    });

    // Save edit (button)
    saveAction.addEventListener('click', function () {
        saveEdit(task.id, editField.value.trim(), li);
    });

    // Save edit (Enter key)
    editField.addEventListener('keydown', function (e) {
        if (e.key === 'Enter') {
            saveEdit(task.id, editField.value.trim(), li);
        }
        if (e.key === 'Escape') {
            li.classList.remove('is-editing');
        }
    });

    // Delete
    delAction.addEventListener('click', function () {
        deleteTask(task.id, li);
    });

    return li;
}

// ==========================================
// CRUD OPERATIONS
// ==========================================

// -- Add --
function addTask() {
    var rawText = taskTextInput.value.trim();
    var priority = priorityInput.value;
    var dueDate = dateInput.value;

    // Validate
    if (rawText === '') {
        taskTextInput.style.borderColor = '#f87171';
        taskTextInput.focus();
        setTimeout(function () {
            taskTextInput.style.borderColor = '';
        }, 1400);
        return;
    }

    var newTask = {
        id: Date.now(),
        text: rawText,
        priority: priority,
        dueDate: dueDate,
        done: false
    };

    tasks.unshift(newTask); // most recent task appears first
    saveToStorage();
    renderAll();

    // Reset the form
    taskTextInput.value = '';
    priorityInput.value = 'Normal';
    dateInput.value = '';
    taskTextInput.focus();
}

// -- Toggle Done --
function toggleDone(taskId) {
    for (var i = 0; i < tasks.length; i++) {
        if (tasks[i].id === taskId) {
            tasks[i].done = !tasks[i].done;
            break;
        }
    }
    saveToStorage();
    renderAll();
}

// -- Save Edit --
function saveEdit(taskId, newText, listItem) {
    if (newText === '') return;

    for (var i = 0; i < tasks.length; i++) {
        if (tasks[i].id === taskId) {
            tasks[i].text = newText;
            break;
        }
    }

    listItem.classList.remove('is-editing');
    saveToStorage();
    renderAll();
}

// -- Delete --
function deleteTask(taskId, listItem) {
    listItem.classList.add('removing');

    // Wait for animation before modifying the array
    setTimeout(function () {
        tasks = tasks.filter(function (t) { return t.id !== taskId; });
        saveToStorage();
        renderAll();
    }, 320);
}

// -- Clear all done tasks --
function clearDoneTasks() {
    var hasDone = tasks.some(function (t) { return t.done; });
    if (!hasDone) return;

    tasks = tasks.filter(function (t) { return !t.done; });
    saveToStorage();
    renderAll();
}

// ==========================================
// EVENT LISTENERS
// ==========================================

// Add button click
addBtn.addEventListener('click', addTask);

// Enter key in main input
taskTextInput.addEventListener('keypress', function (e) {
    if (e.key === 'Enter') {
        addTask();
    }
});

// Filter tabs
filterTabs.forEach(function (tab) {
    tab.addEventListener('click', function () {
        filterTabs.forEach(function (t) { t.classList.remove('active'); });
        tab.classList.add('active');
        activeFilter = tab.getAttribute('data-filter');
        renderAll();
    });
});

// Clear Done button
clearDoneBtn.addEventListener('click', clearDoneTasks);

// ==========================================
// HELPERS
// ==========================================

// Prevent XSS when inserting user text into HTML
function escapeHtml(text) {
    return text
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#039;');
}

// ==========================================
// INIT – Start the app
// ==========================================
loadFromStorage();
renderAll();
