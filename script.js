document.addEventListener('DOMContentLoaded', function () {
    const taskInput = document.getElementById('taskInput');
    const dateInput = document.getElementById('dateInput');
    const timeInput = document.getElementById('timeInput');
    const priorityIcon = document.getElementById('priorityIcon');
    const prioritySelectDropdown = document.getElementById('prioritySelect');
    const addTaskBtn = document.getElementById('addTaskBtn');
    const taskList = document.getElementById('taskList');
    const filterButtons = document.querySelectorAll('.filter-btn');

    let tasks = JSON.parse(localStorage.getItem('tasks')) || [];

    flatpickr(dateInput, {
        dateFormat: "d/m/Y",
        defaultDate: "today"
    });

    flatpickr(timeInput, {
        enableTime: true,
        noCalendar: true,
        dateFormat: "h:i K",
        time_24hr: false
    });

    function saveTasksToLocalStorage() {
        localStorage.setItem('tasks', JSON.stringify(tasks));
    }

    function parseDateTime(dateStr, timeStr) {
        if (!dateStr) return null;

        const [day, month, year] = dateStr.split('/');
        if (!day || !month || !year) return null;

        let hours = 0, minutes = 0;
        if (timeStr) {
            const [time, modifier] = timeStr.split(' ');
            let [h, m] = time.split(':').map(Number);
            if (modifier && modifier.toLowerCase() === 'pm' && h < 12) h += 12;
            if (modifier && modifier.toLowerCase() === 'am' && h === 12) h = 0;
            hours = h;
            minutes = m || 0;
        }

        return new Date(year, month - 1, day, hours, minutes);
    }

    function formatDate(dateString) {
        if (!dateString) return '';
        const [day, month, year] = dateString.split('/');
        const date = new Date(`${year}-${month}-${day}`);
        const options = { weekday: 'short', year: 'numeric', month: 'short', day: 'numeric' };
        return date.toLocaleDateString(undefined, options);
    }

    function formatTime(timeString) {
        return timeString || '';
    }

    function capitalizeFirstLetter(string) {
        return string.charAt(0).toUpperCase() + string.slice(1);
    }

    function updatePriorityIconColor() {
        priorityIcon.className = `fas fa-flag priority-${prioritySelectDropdown.value}`;
    }

    prioritySelectDropdown.addEventListener('change', updatePriorityIconColor);
    updatePriorityIconColor();

    function addTask() {
        const taskText = taskInput.value.trim();
        const taskDate = dateInput.value;
        const taskTime = timeInput.value;
        const taskPriority = prioritySelectDropdown.value;

        if (taskText === '') {
            alert('Please enter a task!');
            return;
        }

        const taskObj = {
            id: Date.now(),
            text: taskText,
            date: taskDate,
            time: taskTime,
            priority: taskPriority,
            completed: false
        };

        tasks.push(taskObj);
        saveTasksToLocalStorage();
        renderTasks();

        taskInput.value = '';
        timeInput.value = '';
    }

    function addTaskEventListeners(taskItem, taskId) {
        const checkbox = taskItem.querySelector('.task-checkbox');
        const editBtn = taskItem.querySelector('.edit-btn');
        const deleteBtn = taskItem.querySelector('.delete-btn');
        const taskTitle = taskItem.querySelector('.task-title');

        checkbox.addEventListener('change', function () {
            const task = tasks.find(t => t.id === taskId);
            task.completed = !task.completed;
            saveTasksToLocalStorage();
            renderTasks();
        });

        editBtn.addEventListener('click', function () {
            const task = tasks.find(t => t.id === taskId);

            const editForm = document.createElement('div');
            editForm.className = 'edit-form';
            editForm.innerHTML = `
                <input type="text" class="edit-input" value="${task.text}">
                <button class="save-btn"><i class="fas fa-check"></i></button>
            `;

            taskTitle.innerHTML = '';
            taskTitle.appendChild(editForm);

            const editInput = editForm.querySelector('.edit-input');
            const saveBtn = editForm.querySelector('.save-btn');

            editInput.focus();

            function saveEdit() {
                const newTitle = editInput.value.trim();
                if (newTitle) {
                    const task = tasks.find(t => t.id === taskId);
                    task.text = newTitle;
                    saveTasksToLocalStorage();
                    renderTasks();
                }
            }

            saveBtn.addEventListener('click', saveEdit);
            editInput.addEventListener('keypress', function (e) {
                if (e.key === 'Enter') {
                    saveEdit();
                }
            });
        });

        deleteBtn.addEventListener('click', function () {
            taskItem.classList.add('deleting');
            setTimeout(() => {
                tasks = tasks.filter(t => t.id !== taskId);
                saveTasksToLocalStorage();
                renderTasks();
            }, 300);
        });
    }

    function renderTasks(filter = document.querySelector('.filter-btn.active').dataset.filter) {
        taskList.innerHTML = '';

        tasks.sort((a, b) => {
            const dateA = parseDateTime(a.date, a.time) || Infinity;
            const dateB = parseDateTime(b.date, b.time) || Infinity;
            return dateA - dateB;
        });

        const filteredTasks = tasks.filter(task => {
            if (filter === 'all') return true;
            if (filter === 'active') return !task.completed;
            if (filter === 'completed') return task.completed;
        });

        if (filteredTasks.length === 0) {
            showEmptyState(filter);
            return;
        }

        const now = new Date();

        filteredTasks.forEach(task => {
            const taskItem = document.createElement('li');
            taskItem.className = 'task-item';
            taskItem.dataset.priority = task.priority;
            if (task.completed) taskItem.classList.add('completed');

            const dueDateTime = parseDateTime(task.date, task.time);
            if (dueDateTime && dueDateTime < now && !task.completed) {
                taskItem.classList.add('overdue');
            }

            taskItem.innerHTML = `
                <input type="checkbox" class="task-checkbox" ${task.completed ? 'checked' : ''}>
                <div class="task-content">
                    <div class="task-title ${task.completed ? 'completed' : ''}">${task.text}</div>
                    <div class="task-details">
                        ${task.date ? `<span class="task-date"><i class="far fa-calendar-alt"></i> ${formatDate(task.date)}</span>` : ''}
                        ${task.time ? `<span class="task-time"><i class="far fa-clock"></i> ${formatTime(task.time)}</span>` : ''}
                        <span class="task-priority ${task.priority}"><i class="fas fa-flag"></i> ${capitalizeFirstLetter(task.priority)} Priority</span>
                    </div>
                </div>
                <div class="task-actions">
                    <button class="action-btn edit-btn" title="Edit Task"><i class="fas fa-edit"></i></button>
                    <button class="action-btn delete-btn" title="Delete Task"><i class="fas fa-trash-alt"></i></button>
                </div>
            `;

            addTaskEventListeners(taskItem, task.id);
            taskList.appendChild(taskItem);
        });
    }

    function showEmptyState(filter) {
        const emptyState = document.createElement('div');
        emptyState.className = 'empty-state';
        if (filter === 'all') emptyState.innerHTML = `<i class="fas fa-tasks"></i><h3>No tasks yet</h3><p>Add your first task to get started!</p>`;
        else if (filter === 'active') emptyState.innerHTML = `<i class="fas fa-tasks"></i><h3>No active tasks</h3>`;
        else if (filter === 'completed') emptyState.innerHTML = `<i class="fas fa-tasks"></i><h3>No completed tasks yet</h3>`;
        taskList.appendChild(emptyState);
    }

    addTaskBtn.addEventListener('click', addTask);

    taskInput.addEventListener('keypress', function (e) {
        if (e.key === 'Enter') {
            addTask();
        }
    });

    filterButtons.forEach(button => {
        button.addEventListener('click', function () {
            filterButtons.forEach(btn => btn.classList.remove('active'));
            this.classList.add('active');
            renderTasks(this.dataset.filter);
        });
    });

    renderTasks();
});