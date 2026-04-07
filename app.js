// ---------- App State ----------
let appointments = JSON.parse(localStorage.getItem('appointments')) || [
    { id: '1', patient: 'Henry James', doctor: 'James Marry', hospital: 'Salus Center', specialty: 'Dermatology', date: '2026-04-07', time: '09:00', status: 'Arrived' },
    { id: '2', patient: 'Emma Watson', doctor: 'James Marry', hospital: 'City Medical Hub', specialty: 'Cardiology', date: '2026-04-07', time: '12:00', status: 'Arrived' },
    { id: '3', patient: 'Michael Chen', doctor: 'Sarah Johnson', hospital: 'Salus Center', specialty: 'Neurology', date: '2026-04-10', time: '10:30', status: 'Arrived' }
];
let currentMonthOffset = 0;
let currentView = 'calendar';
let isSidebarExpanded = false;

// DOM Elements
const calendarGrid = document.getElementById('calendar-grid');
const currentMonthDisplay = document.getElementById('current-month-display');
const appointmentTableBody = document.getElementById('appointment-table-body');
const modalOverlay = document.getElementById('modal-overlay');
const appointmentForm = document.getElementById('appointment-form');
const appContainer = document.getElementById('app-container');

// ---------- Helper Functions ----------
function formatYMD(date) {
    return date.toISOString().split('T')[0];
}

function formatDisplayDate(dateStr) {
    if (!dateStr) return '';
    const [y, m, d] = dateStr.split('-');
    return `${d}/${m}/${y}`;
}

function addMinutesToTime(time, mins) {
    let [h, m] = time.split(':').map(Number);
    let date = new Date(0, 0, 0, h, m + mins);
    return date.toTimeString().slice(0, 5);
}

function saveToLocal() {
    localStorage.setItem('appointments', JSON.stringify(appointments));
}

function escapeHtml(str) {
    if (!str) return '';
    return str.replace(/[&<>]/g, function(m) {
        if (m === '&') return '&amp;';
        if (m === '<') return '&lt;';
        if (m === '>') return '&gt;';
        return m;
    });
}

// ---------- Calendar Logic ----------
function initCalendar() {
    const todayDate = new Date();
    const targetDate = new Date(todayDate.getFullYear(), todayDate.getMonth() + currentMonthOffset, 1);
    const monthNames = targetDate.toLocaleString('default', { month: 'long', year: 'numeric' });
    currentMonthDisplay.innerText = monthNames;

    calendarGrid.innerHTML = '';
    const weekdays = ['SUN', 'MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT'];
    weekdays.forEach(day => {
        let headerDiv = document.createElement('div');
        headerDiv.className = 'day-header';
        headerDiv.innerText = day;
        calendarGrid.appendChild(headerDiv);
    });

    const firstDayIndex = targetDate.getDay();
    const daysInMonth = new Date(targetDate.getFullYear(), targetDate.getMonth() + 1, 0).getDate();
    const prevMonthDays = new Date(targetDate.getFullYear(), targetDate.getMonth(), 0).getDate();

    // Previous month cells
    for (let i = firstDayIndex; i > 0; i--) {
        calendarGrid.appendChild(createDayCell(prevMonthDays - i + 1, false, false, null));
    }

    // Current month cells
    for (let i = 1; i <= daysInMonth; i++) {
        const isToday = (todayDate.getDate() === i && todayDate.getMonth() === targetDate.getMonth() && todayDate.getFullYear() === targetDate.getFullYear());
        const cellDate = new Date(targetDate.getFullYear(), targetDate.getMonth(), i);
        calendarGrid.appendChild(createDayCell(i, true, isToday, cellDate));
    }

    // Next month cells to fill grid
    const totalCells = calendarGrid.children.length;
    const remaining = 42 - totalCells;
    for (let i = 1; i <= remaining; i++) {
        calendarGrid.appendChild(createDayCell(i, false, false, null));
    }
}

function createDayCell(dayNum, isCurrent, isToday, cellDateObj) {
    const cell = document.createElement('div');
    cell.className = `day-cell ${isCurrent ? 'current' : ''} ${isToday ? 'today' : ''}`;
    let dateStr = '';
    if (isCurrent && cellDateObj) dateStr = formatYMD(cellDateObj);
    
    cell.innerHTML = `<div style="font-weight: 600; font-size:0.8rem;">${dayNum}</div>`;
    
    if (isCurrent && dateStr) {
        const dayAppts = appointments.filter(a => a.date === dateStr);
        dayAppts.forEach(app => {
            const badge = document.createElement('div');
            badge.className = 'appt-badge';
            badge.innerHTML = `
                <span><i class="fa-regular fa-clock"></i> ${app.time} • ${app.patient.split(' ')[0]}</span>
                <span style="display:flex; gap:6px;">
                    <i class="fa-solid fa-pen" style="font-size:0.65rem; cursor:pointer;" onclick="event.stopPropagation(); editAppointment('${app.id}')"></i>
                    <i class="fa-solid fa-trash" style="font-size:0.65rem; cursor:pointer; color:#c53030;" onclick="event.stopPropagation(); deleteAppointment('${app.id}')"></i>
                </span>
            `;
            cell.appendChild(badge);
        });
        
        cell.onclick = () => {
            openModal();
            document.getElementById('form-date').value = dateStr;
        };
    }
    return cell;
}

// ---------- Dashboard Logic ----------
function renderAppointmentsList(filteredList = null) {
    const data = filteredList || appointments;
    appointmentTableBody.innerHTML = '';
    
    if (data.length === 0) {
        appointmentTableBody.innerHTML = '<tr><td colspan="7" style="text-align:center; padding:40px;">No appointments found</td></tr>';
        return;
    }
    
    data.sort((a, b) => (a.date + a.time).localeCompare(b.date + b.time));
    
    data.forEach(app => {
        const row = document.createElement('tr');
        row.innerHTML = `
            <td><span class="patient-blue" onclick="editAppointment('${app.id}')">${escapeHtml(app.patient)}</span></td>
            <td><span class="doctor-blue">${escapeHtml(app.doctor)}</span></td>
            <td style="color:#4A5568;">${escapeHtml(app.hospital)}</td>
            <td style="color:#4A5568;">${escapeHtml(app.specialty)}</td>
            <td>${formatDisplayDate(app.date)}</td>
            <td style="color:#3182CE;">${app.time} - ${addMinutesToTime(app.time, 15)}</td>
            <td>
                <i class="fa-regular fa-pen-to-square" style="color:#3182CE; cursor:pointer; margin-right:14px;" onclick="editAppointment('${app.id}')"></i>
                <i class="fa-regular fa-trash-can" style="color:#E53E3E; cursor:pointer;" onclick="deleteAppointment('${app.id}')"></i>
            </td>
        `;
        appointmentTableBody.appendChild(row);
    });
}

function filterAppointments() {
    const patientQ = document.getElementById('search-patient')?.value.toLowerCase() || '';
    const doctorQ = document.getElementById('search-doctor')?.value.toLowerCase() || '';
    const filtered = appointments.filter(app => 
        app.patient.toLowerCase().includes(patientQ) && 
        app.doctor.toLowerCase().includes(doctorQ)
    );
    renderAppointmentsList(filtered);
}

// ---------- CRUD Operations ----------
function saveAppointment() {
    const id = document.getElementById('appointment-id').value;
    const newApp = {
        id: id || Date.now().toString(),
        patient: document.getElementById('form-patient-name').value.trim(),
        doctor: document.getElementById('form-doctor-name').value,
        hospital: document.getElementById('form-hospital-name').value,
        specialty: document.getElementById('form-specialty').value,
        date: document.getElementById('form-date').value,
        time: document.getElementById('form-time').value,
        status: 'Arrived'
    };
    
    if (!newApp.patient || !newApp.doctor || !newApp.hospital || !newApp.specialty || !newApp.date || !newApp.time) {
        alert("Please fill all required fields");
        return;
    }
    
    if (id) {
        const idx = appointments.findIndex(a => a.id === id);
        if (idx !== -1) appointments[idx] = newApp;
    } else {
        appointments.push(newApp);
    }
    
    saveToLocal();
    closeModal();
    
    if (currentView === 'calendar') {
        initCalendar();
    } else {
        renderAppointmentsList();
    }
}

function editAppointment(id) {
    const app = appointments.find(a => a.id === id);
    if (!app) return;
    
    openModal();
    document.getElementById('modal-title').innerText = 'Edit Appointment';
    document.getElementById('appointment-id').value = app.id;
    document.getElementById('form-patient-name').value = app.patient;
    document.getElementById('form-doctor-name').value = app.doctor;
    document.getElementById('form-hospital-name').value = app.hospital;
    document.getElementById('form-specialty').value = app.specialty;
    document.getElementById('form-date').value = app.date;
    document.getElementById('form-time').value = app.time;
    document.getElementById('form-reason').value = '';
}

function deleteAppointment(id) {
    if (confirm('Delete this appointment permanently?')) {
        appointments = appointments.filter(a => a.id !== id);
        saveToLocal();
        
        if (currentView === 'calendar') {
            initCalendar();
        } else {
            renderAppointmentsList();
        }
    }
}

// ---------- UI Control Functions ----------
function openModal() {
    modalOverlay.classList.remove('hidden');
    document.getElementById('modal-title').innerText = 'Schedule Appointment';
    document.getElementById('appointment-id').value = '';
    document.getElementById('appointment-form').reset();
}

function closeModal(e) {
    modalOverlay.classList.add('hidden');
}

function changeMonth(delta) {
    currentMonthOffset += delta;
    initCalendar();
}

function goToToday() {
    currentMonthOffset = 0;
    initCalendar();
}

function changeZoomMode(mode) {
    // For future implementation of week/day view
    console.log("Zoom mode:", mode);
    initCalendar();
}

function toggleSidebar() {
    isSidebarExpanded = !isSidebarExpanded;
    appContainer.classList.toggle('expanded', isSidebarExpanded);
}

function switchView(view) {
    currentView = view;
    document.getElementById('calendar-view').classList.toggle('hidden', view !== 'calendar');
    document.getElementById('dashboard-view').classList.toggle('hidden', view !== 'dashboard');
    document.getElementById('sidemenu-calendar').classList.toggle('active', view === 'calendar');
    document.getElementById('sidemenu-dashboard').classList.toggle('active', view === 'dashboard');
    
    if (view === 'calendar') {
        initCalendar();
    } else {
        renderAppointmentsList();
    }
}

// ---------- Event Listeners ----------
appointmentForm.addEventListener('submit', (e) => {
    e.preventDefault();
    saveAppointment();
});

document.addEventListener('DOMContentLoaded', () => {
    initCalendar();
    renderAppointmentsList();
});

// Auto-collapse sidebar on small screens
window.addEventListener('resize', () => {
    if (window.innerWidth < 640 && isSidebarExpanded) {
        toggleSidebar();
    }
});