const video = document.getElementById("video");
const canvas = document.getElementById("canvas");
const ctx = canvas.getContext("2d");

const startBtn = document.getElementById("startBtn");
const captureBtn = document.getElementById("captureBtn");
const recordBtn = document.getElementById("recordBtn");

const blurEffect = document.getElementById("blurEffect");
const gestureMessage = document.getElementById("gestureMessage");
const hearts = document.getElementById("hearts");
const flash = document.getElementById("flash");

const loading = document.getElementById("loading");

const statusDot = document.getElementById("statusDot");
const statusText = document.getElementById("statusText");

const cameraLabel = document.getElementById("cameraLabel");
const timerElement = document.getElementById("timer");

let stream = null;
let camera = null;

let loveMode = false;

let mediaRecorder = null;
let recordedChunks = [];

let recording = false;
let recordingStart = 0;
let timerInterval = null;

let lastHeart = 0;


/* =================================
   START CAMERA
================================= */

startBtn.addEventListener("click", startCamera);


async function startCamera() {

    loading.classList.remove("hidden");

    try {

        stream = await navigator.mediaDevices.getUserMedia({

            video: {

                width: {
                    ideal: 1280
                },

                height: {
                    ideal: 720
                },

                facingMode: {
                    ideal: "user"
                }

            },

            audio: false

        });

        video.srcObject = stream;

        await video.play();

        statusText.textContent = "ONLINE";

        statusDot.style.background = "#22c55e";

        statusDot.style.boxShadow =
            "0 0 12px rgba(34,197,94,.8)";

        cameraLabel.textContent =
            "CAMERA ACTIVE";

        startBtn.innerHTML =
            "✓ CAMERA ACTIVE";

        startBtn.disabled = true;

        captureBtn.disabled = false;
        recordBtn.disabled = false;

        loading.classList.add("hidden");

        setupCanvas();

        startHandDetection();

    }

    catch (error) {

        console.error(error);

        loading.classList.add("hidden");

        alert(
            "Kamera tidak dapat dibuka.\n\n" +
            "Pastikan izin kamera sudah diberikan."
        );

    }

}


/* =================================
   CANVAS
================================= */

function setupCanvas() {

    canvas.width =
        video.videoWidth;

    canvas.height =
        video.videoHeight;

}


/* =================================
   MEDIAPIPE
================================= */

const hands = new Hands({

    locateFile: (file) => {

        return `
        https://cdn.jsdelivr.net/npm/@mediapipe/hands/${file}
        `;

    }

});


hands.setOptions({

    maxNumHands: 1,

    modelComplexity: 1,

    minDetectionConfidence: .6,

    minTrackingConfidence: .6

});


hands.onResults(handleHands);


/* =================================
   START HAND DETECTION
================================= */

function startHandDetection() {

    camera = new Camera(video, {

        width: 1280,

        height: 720,

        onFrame: async () => {

            await hands.send({
                image: video
            });

        }

    });

    camera.start();

}


/* =================================
   HAND RESULTS
================================= */

function handleHands(results) {

    if (
        !results.multiHandLandmarks ||
        results.multiHandLandmarks.length === 0
    ) {

        disableLoveMode();

        return;

    }

    const hand =
        results.multiHandLandmarks[0];

    const fingers =
        detectFingers(hand);

    /*
        Dua jari:
        index + middle
    */

    if (fingers === 2) {

        enableLoveMode(hand);

    }

    else {

        disableLoveMode();

    }

}


/* =================================
   FINGER DETECTION
================================= */

function detectFingers(hand) {

    let count = 0;

    /*
        INDEX
    */

    if (
        hand[8].y <
        hand[6].y
    ) {

        count++;

    }


    /*
        MIDDLE
    */

    if (
        hand[12].y <
        hand[10].y
    ) {

        count++;

    }


    /*
        RING
    */

    if (
        hand[16].y <
        hand[14].y
    ) {

        count++;

    }


    /*
        PINKY
    */

    if (
        hand[20].y <
        hand[18].y
    ) {

        count++;

    }

    return count;

}


/* =================================
   LOVE MODE
================================= */

function enableLoveMode(hand) {

    if (!loveMode) {

        loveMode = true;

        blurEffect.classList.add("active");

        gestureMessage.classList.add("active");

        gestureMessage.innerHTML =
            "<strong>❤️</strong>" +
            "<span>LOVE MODE ACTIVE</span>";

    }

    const now = Date.now();

    if (now - lastHeart > 180) {

        const point = hand[8];

        createHeart(
            point.x,
            point.y
        );

        lastHeart = now;

    }

}


/* =================================
   DISABLE LOVE MODE
================================= */

function disableLoveMode() {

    if (!loveMode) {
        return;
    }

    loveMode = false;

    blurEffect.classList.remove("active");

    gestureMessage.classList.remove("active");

    gestureMessage.innerHTML =
        "<strong>✌️</strong>" +
        "<span>SHOW TWO FINGERS</span>";

}


/* =================================
   CREATE HEART
================================= */

function createHeart(x, y) {

    const heart =
        document.createElement("div");

    heart.className = "heart";

    const heartTypes = [
        "❤️",
        "💗",
        "💖",
        "💕"
    ];

    heart.textContent =
        heartTypes[
            Math.floor(
                Math.random() *
                heartTypes.length
            )
        ];

    heart.style.left =
        `${(1 - x) * 100}%`;

    heart.style.top =
        `${y * 100}%`;

    heart.style.setProperty(
        "--move-x",
        `${Math.random() * 120 - 60}px`
    );

    heart.style.fontSize =
        `${20 + Math.random() * 25}px`;

    hearts.appendChild(heart);

    setTimeout(() => {

        heart.remove();

    }, 2000);

}


/* =================================
   PHOTO
================================= */

captureBtn.addEventListener(
    "click",
    capturePhoto
);


function capturePhoto() {

    if (!stream) {
        return;
    }

    const photo =
        document.createElement("canvas");

    photo.width =
        video.videoWidth;

    photo.height =
        video.videoHeight;

    const photoCtx =
        photo.getContext("2d");

    /*
        Mirror camera
    */

    photoCtx.translate(
        photo.width,
        0
    );

    photoCtx.scale(-1, 1);

    photoCtx.drawImage(
        video,
        0,
        0,
        photo.width,
        photo.height
    );

    /*
        Flash effect
    */

    flash.classList.remove("active");

    void flash.offsetWidth;

    flash.classList.add("active");


    /*
        Download
    */

    const link =
        document.createElement("a");

    link.download =
        `blurcam-${Date.now()}.png`;

    link.href =
        photo.toDataURL("image/png");

    link.click();

}


/* =================================
   RECORD
================================= */

recordBtn.addEventListener(
    "click",
    toggleRecording
);


function toggleRecording() {

    if (!recording) {

        startRecording();

    }

    else {

        stopRecording();

    }

}


/* =================================
   START RECORDING
================================= */

function startRecording() {

    recordedChunks = [];

    let mimeType =
        "video/webm;codecs=vp9";

    if (
        !MediaRecorder.isTypeSupported(
            mimeType
        )
    ) {

        mimeType = "video/webm";

    }

    try {

        mediaRecorder =
            new MediaRecorder(
                stream,
                {
                    mimeType
                }
            );

    }

    catch (error) {

        alert(
            "Browser tidak mendukung perekaman video."
        );

        return;

    }


    mediaRecorder.ondataavailable =
        (event) => {

            if (
                event.data &&
                event.data.size > 0
            ) {

                recordedChunks.push(
                    event.data
                );

            }

        };


    mediaRecorder.onstop =
        saveRecording;


    mediaRecorder.start();


    recording = true;

    recordBtn.classList.add(
        "recording"
    );

    recordBtn.innerHTML =
        "■ STOP RECORDING";


    recordingStart =
        Date.now();

    timerInterval =
        setInterval(updateTimer, 500);

}


/* =================================
   STOP RECORDING
================================= */

function stopRecording() {

    if (!mediaRecorder) {
        return;
    }

    mediaRecorder.stop();

    recording = false;

    recordBtn.classList.remove(
        "recording"
    );

    recordBtn.innerHTML =
        "● RECORD";

    clearInterval(timerInterval);

    timerElement.textContent =
        "00:00";

}


/* =================================
   SAVE RECORDING
================================= */

function saveRecording() {

    const blob =
        new Blob(
            recordedChunks,
            {
                type: "video/webm"
            }
        );

    const url =
        URL.createObjectURL(blob);

    const link =
        document.createElement("a");

    link.href = url;

    link.download =
        `blurcam-${Date.now()}.webm`;

    link.click();

    setTimeout(() => {

        URL.revokeObjectURL(url);

    }, 1000);

}


/* =================================
   TIMER
================================= */

function updateTimer() {

    const elapsed =
        Date.now() -
        recordingStart;

    const seconds =
        Math.floor(
            elapsed / 1000
        );

    const minutes =
        Math.floor(
            seconds / 60
        );

    const secs =
        seconds % 60;

    timerElement.textContent =
        `${String(minutes).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;

}