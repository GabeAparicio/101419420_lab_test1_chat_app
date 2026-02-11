const username = localStorage.getItem("username");
if (!username) window.location.href = "/view/login.html";

$("#me").text(username);

const socket = io();
socket.emit("register", { username });

let currentRoom = null;
let typingRoomTimeout = null;
let typingPrivateTimeout = null;

async function loadUsersForPrivateDropdown() {
    const res = await fetch("/api/users");
    const data = await res.json();
    const users = (data.users || []).filter(u => u !== username);
    $("#toUser").empty();
    if (users.length === 0) {
        $("#toUser").append(`<option value="">(no other users)</option>`);
    } else {
        users.forEach(u => $("#toUser").append(`<option value="${u}">${u}</option>`));
    }
}
loadUsersForPrivateDropdown();

function escapeHtml(str) {
    return (str || "")
        .replaceAll("&","&amp;")
        .replaceAll("<","&lt;")
        .replaceAll(">","&gt;")
        .replaceAll('"',"&quot;")
        .replaceAll("'","&#039;");
}

function appendRoomMsg(m) {
    const time = new Date(m.date_sent).toLocaleTimeString();
    $("#roomBox").append(
        `<div>
      <b>[${escapeHtml(m.room)}] ${escapeHtml(m.from_user)}</b>
      <span class="text-muted small">${time}</span>
      <div>${escapeHtml(m.message)}</div>
      <hr>
    </div>`
    );
    $("#roomBox").scrollTop($("#roomBox")[0].scrollHeight);
}

function appendPrivateMsg(m) {
    const time = new Date(m.date_sent).toLocaleTimeString();
    const who = m.from_user === username ? `Me -> ${m.to_user}` : `${m.from_user} -> Me`;
    $("#privateBox").append(
        `<div>
      <b>${escapeHtml(who)}</b>
      <span class="text-muted small">${time}</span>
      <div>${escapeHtml(m.message)}</div>
      <hr>
    </div>`
    );
    $("#privateBox").scrollTop($("#privateBox")[0].scrollHeight);
}

$("#btnLogout").on("click", () => {
    localStorage.removeItem("username");
    window.location.href = "/view/login.html";
});

$("#btnJoin").on("click", () => {
    const room = $("#room").val();
    currentRoom = room;
    $("#currentRoom").text(room);
    $("#roomBox").empty();
    socket.emit("joinRoom", { username, room });
});

$("#btnLeave").on("click", () => {
    if (!currentRoom) return;
    socket.emit("leaveRoom", { room: currentRoom });
    currentRoom = null;
    $("#currentRoom").text("none");
});

$("#sendRoom").on("click", () => {
    const msg = $("#roomInput").val().trim();
    if (!msg || !currentRoom) return;
    socket.emit("roomMessage", { from_user: username, room: currentRoom, message: msg });
    $("#roomInput").val("");
});

$("#roomInput").on("input", () => {
    if (!currentRoom) return;
    socket.emit("typingRoom", { room: currentRoom, username });
});
$("#roomInput").on("keypress", function(e) {
    if (e.which === 13) { // Enter key
        e.preventDefault();
        $("#sendRoom").click();
    }
});

$("#sendPrivate").on("click", () => {
    const to_user = $("#toUser").val();
    const msg = $("#privateInput").val().trim();
    if (!to_user || !msg) return;
    socket.emit("privateMessage", { from_user: username, to_user, message: msg });
    $("#privateInput").val("");
});

$("#privateInput").on("input", () => {
    const to_user = $("#toUser").val();
    if (!to_user) return;
    socket.emit("typingPrivate", { from_user: username, to_user });
});
$("#privateInput").on("keypress", function(e) {
    if (e.which === 13) { // Enter key
        e.preventDefault();
        $("#sendPrivate").click();
    }
});

// ---- socket listeners ----
socket.on("system", (text) => {
    $("#roomBox").append(`<div class="text-muted">${escapeHtml(text)}</div><hr>`);
});

socket.on("roomHistory", (msgs) => {
    msgs.forEach(appendRoomMsg);
});

socket.on("roomMessage", (m) => {
    if (currentRoom && m.room === currentRoom) appendRoomMsg(m);
});

socket.on("typingRoom", ({ username: u }) => {
    $("#typingRoom").text(`${u} is typing...`);
    clearTimeout(typingRoomTimeout);
    typingRoomTimeout = setTimeout(() => $("#typingRoom").text(""), 1200);
});

socket.on("privateMessage", (m) => {
    appendPrivateMsg(m);
});

socket.on("typingPrivate", ({ from_user }) => {
    $("#typingPrivate").text(`${from_user} is typing...`);
    clearTimeout(typingPrivateTimeout);
    typingPrivateTimeout = setTimeout(() => $("#typingPrivate").text(""), 1200);
});

socket.on("onlineUsers", (users) => {
    $("#onlineUsers").text(users.join(", "));
});
