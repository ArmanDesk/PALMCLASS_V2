
/* ==========================================================
   PALMCLASS V2
   AI IMAGE CLASSIFICATION DASHBOARD
   FULL JAVASCRIPT + PDF REPORT SYSTEM
========================================================== */


/* ==========================================================
   01. CONFIGURATION
========================================================== */

const CONFIG = {
    API_URL: "http://127.0.0.1:8000",
    PREDICT_ENDPOINT: "/predict",
    HEALTH_ENDPOINT: "/health",

    MAX_FILE_SIZE: 10 * 1024 * 1024,

    ALLOWED_TYPES: [
        "image/jpeg",
        "image/png",
        "image/webp"
    ],

    HISTORY_KEY: "palmclass_history",
    INTRO_DURATION: 6500,

    MAX_HISTORY: 50,

    PDF_LIBRARY_URL:
        "https://cdnjs.cloudflare.com/ajax/libs/jspdf/2.5.2/jspdf.umd.min.js"
};


/* ==========================================================
   02. DOM ELEMENTS
========================================================== */

const elements = {
    intro: document.getElementById("palm-intro"),

    navLinks: document.querySelectorAll(".nav-link"),

    apiStatusDot: document.getElementById("api-status-dot"),
    apiStatusText: document.getElementById("api-status-text"),
    topApiDot: document.getElementById("top-api-dot"),
    topApiStatus: document.getElementById("top-api-status"),
    modelStatus: document.getElementById("model-status"),

    dateDisplay: document.getElementById("date-display"),

    uploadArea: document.getElementById("upload-area"),
    previewArea: document.getElementById("preview-area"),
    imageInput: document.getElementById("image-input"),
    uploadButton: document.getElementById("upload-button"),
    imagePreview: document.getElementById("image-preview"),
    fileName: document.getElementById("file-name"),
    removeImage: document.getElementById("remove-image"),
    analyzeButton: document.getElementById("analyze-button"),
    classifierStatus: document.getElementById("classifier-status"),

    // AI SCANNER ELEMENTS
    scannerContainer: document.getElementById("scanner-container"),
    scannerOverlay: document.getElementById("ai-scanner-overlay"),
    scannerLabel: document.getElementById("scanner-image-label"),

    processingPanel: document.getElementById("ai-processing-panel"),
    processingPercentage: document.getElementById("processing-percentage"),
    processingProgress: document.getElementById("processing-progress-fill"),
    processingMessage: document.getElementById("processing-message"),

    stageUpload: document.getElementById("stage-upload"),
    stagePreprocessing: document.getElementById("stage-preprocessing"),
    stageInference: document.getElementById("stage-inference"),
    stageClassification: document.getElementById("stage-classification"),


    resultStatus: document.getElementById("result-status"),
    resultEmpty: document.getElementById("result-empty"),
    resultContent: document.getElementById("result-content"),
    predictionResult: document.getElementById("prediction-result"),
    confidenceValue: document.getElementById("confidenceValue"),
    confidenceFill: document.getElementById("confidence-fill"),

    probabilityList: document.getElementById("probability-list"),

    historyList: document.getElementById("history-list"),
    historyCount: document.getElementById("history-count"),
    clearHistory: document.getElementById("clear-history"),

    toast: document.getElementById("toast"),
    toastMessage: document.getElementById("toast-message")
};


/* ==========================================================
   03. APPLICATION STATE
========================================================== */

let selectedFile = null;

/* ==========================================================
   AI SCANNER CONTROLS
========================================================== */

function updateScannerStage(stage, percentage, message) {

    const stages = [
        elements.stageUpload,
        elements.stagePreprocessing,
        elements.stageInference,
        elements.stageClassification
    ];

    const messages = [
        "IMAGE INPUT",
        "PREPROCESSING",
        "EFFICIENTNETB0 INFERENCE",
        "CLASSIFICATION"
    ];

    stages.forEach((element, index) => {

        if (!element) return;

        element.classList.remove("is-active", "is-complete");

        const status = element.querySelector(".stage-status");

        if (index < stage) {
            element.classList.add("is-complete");

            if (status) status.textContent = "COMPLETED";

        } else if (index === stage) {
            element.classList.add("is-active");

            if (status) status.textContent = "IN PROGRESS";

        } else {
            if (status) status.textContent = "WAITING";
        }
    });

    if (elements.processingPercentage) {
        elements.processingPercentage.textContent =
            `${percentage}%`;
    }

    if (elements.processingProgress) {
        elements.processingProgress.style.width =
            `${percentage}%`;
    }

    if (elements.processingMessage) {
        elements.processingMessage.textContent = message;
    }

    if (elements.scannerLabel) {
        elements.scannerLabel.textContent = messages[stage] || "AI SCANNING";
    }
}


function startScanner() {

    if (elements.scannerOverlay) {
        elements.scannerOverlay.hidden = false;
        elements.scannerOverlay.classList.add("is-scanning");
    }

    if (elements.scannerContainer) {
        elements.scannerContainer.classList.add("is-scanning");
    }

    if (elements.processingPanel) {
        elements.processingPanel.hidden = false;
    }

    updateScannerStage(
        0,
        0,
        "IMAGE READY — PREPARING REQUEST"
    );
}


function stopScanner(success = false) {

    if (elements.scannerOverlay) {
        elements.scannerOverlay.classList.remove("is-scanning");
        elements.scannerOverlay.hidden = true;
    }

    if (elements.scannerContainer) {
        elements.scannerContainer.classList.remove("is-scanning");
    }

    if (elements.scannerLabel) {
        elements.scannerLabel.textContent = "IMAGE PREVIEW";
    }

    if (elements.processingMessage) {
        elements.processingMessage.textContent = success
            ? "CLASSIFICATION COMPLETED SUCCESSFULLY"
            : "SCANNING STOPPED — CHECK SYSTEM STATUS";
    }

    if (success) {
        updateScannerStage(
            4,
            100,
            "AI CLASSIFICATION COMPLETED"
        );
    } else {
        [
            elements.stageUpload,
            elements.stagePreprocessing,
            elements.stageInference,
            elements.stageClassification
        ].forEach(element => {
            if (!element) return;

            element.classList.remove("is-active");

            const status = element.querySelector(".stage-status");

            if (element.classList.contains("is-complete")) {
                if (status) status.textContent = "COMPLETED";
            } else {
                if (status) status.textContent = "STOPPED";
            }
        });
    }
}

let previewURL = null;
let toastTimer = null;
let isAnalyzing = false;


/* ==========================================================
   04. DATABASE CONFIGURATION
========================================================== */

const IMAGE_DB_NAME = "PALMCLASS_IMAGE_DB";
const IMAGE_STORE_NAME = "images";


/* ==========================================================
   05. INITIALIZATION
========================================================== */

document.addEventListener("DOMContentLoaded", initializeApp);


function initializeApp() {
    initializeIntro();
    initializeDate();
    initializeNavigation();
    initializeUpload();
    initializeHistory();
    initializeAPIStatus();
    initializeReports();
}



/* ==========================================================
   06. PALMCLASS INTRO INITIALIZATION
   DEVELOPER INTRO / SYSTEM BOOT SEQUENCE
========================================================== */

function initializeIntro() {

    if (!elements.intro) return;

    const intro = elements.intro;

    const progress = intro.querySelector(
        ".intro-loading-progress"
    );

    const loadingText = intro.querySelector(
        ".intro-loading-text"
    );

    const loadingTrack = intro.querySelector(
        ".intro-loading-track"
    );

    const systemStatus = intro.querySelector(
        ".intro-system-status"
    );

    const loadingHeading = intro.querySelector(
        ".intro-loading-heading"
    );

    const duration = Math.max(
        Number(CONFIG.INTRO_DURATION) || 5000,
        4000
    );

    const bootMessages = [
        {
            percentage: 10,
            message: "INITIALIZING PALMCLASS INTERFACE..."
        },
        {
            percentage: 30,
            message: "LOADING DEEP LEARNING ENVIRONMENT..."
        },
        {
            percentage: 55,
            message: "CONNECTING AI CLASSIFICATION MODULE..."
        },
        {
            percentage: 80,
            message: "PREPARING EFFICIENTNETB0 MODEL..."
        },
        {
            percentage: 100,
            message: "PALMCLASS SYSTEM INITIALIZATION COMPLETE."
        }
    ];

    let finished = false;
    let startTime = null;
    let animationFrame = null;

    // RESET INTRO STATE
    intro.classList.remove(
        "intro-hidden",
        "is-hidden"
    );

    intro.style.display = "flex";

    if (progress) {
        progress.style.animation = "none";
        progress.style.width = "0%";
    }

    if (loadingText) {
        loadingText.textContent =
            "INITIALIZING PALMCLASS SYSTEM...";
    }

    if (loadingHeading) {
        loadingHeading.lastElementChild.textContent =
            "PLEASE WAIT...";
    }

    if (systemStatus) {
        systemStatus.innerHTML =
            '<span class="intro-dot"></span> INITIALIZING';
    }

    // UPDATE BOOT MESSAGE
    function updateBootMessage(percentage) {

        const currentMessage = [...bootMessages]
            .reverse()
            .find(item => percentage >= item.percentage);

        if (loadingText && currentMessage) {
            loadingText.textContent =
                currentMessage.message;
        }

        if (loadingHeading && percentage >= 100) {
            loadingHeading.lastElementChild.textContent =
                "COMPLETE";
        }

        if (systemStatus && percentage >= 100) {
            systemStatus.innerHTML =
                '<span class="intro-dot"></span> SYSTEM READY';
        }
    }

    // CLOSE INTRO
    function finishIntro() {

        if (finished) return;

        finished = true;

        if (animationFrame) {
            cancelAnimationFrame(animationFrame);
        }

        if (progress) {
            progress.style.width = "100%";
        }

        updateBootMessage(100);

        setTimeout(() => {

            intro.classList.add("is-hidden");

            setTimeout(() => {
                intro.style.display = "none";
            }, 850);

        }, 350);
    }

    // ANIMATION LOOP
    function runBootSequence(timestamp) {

        if (finished) return;

        if (!startTime) {
            startTime = timestamp;
        }

        const elapsed = timestamp - startTime;

        const rawProgress = Math.min(
            (elapsed / duration) * 100,
            100
        );

        const percentage = Math.floor(rawProgress);

        if (progress) {
            progress.style.width = `${rawProgress}%`;
        }

        updateBootMessage(percentage);

        if (percentage >= 100) {
            finishIntro();
            return;
        }

        animationFrame =
            requestAnimationFrame(runBootSequence);
    }

    // ALLOW SKIP WITH ESCAPE
    function handleSkip(event) {

        if (event.key !== "Escape" || finished) return;

        finishIntro();

        document.removeEventListener(
            "keydown",
            handleSkip
        );
    }

    document.addEventListener(
        "keydown",
        handleSkip
    );

    // START SYSTEM BOOT
    animationFrame =
        requestAnimationFrame(runBootSequence);

}


/* ==========================================================
   07. DATE DISPLAY
========================================================== */

function initializeDate() {
    if (!elements.dateDisplay) return;

    const now = new Date();

    elements.dateDisplay.textContent =
        new Intl.DateTimeFormat("id-ID", {
            day: "2-digit",
            month: "short",
            year: "numeric"
        }).format(now).toUpperCase();
}


/* ==========================================================
   08. NAVIGATION
========================================================== */

function initializeNavigation() {

    elements.navLinks.forEach(link => {
        link.addEventListener("click", () => {
            elements.navLinks.forEach(item => {
                item.classList.remove("active");
            });

            link.classList.add("active");
        });
    });

    const sections = document.querySelectorAll(
        ".page-section[id]"
    );

    if ("IntersectionObserver" in window) {

        const observer = new IntersectionObserver(
            entries => {
                entries.forEach(entry => {
                    if (!entry.isIntersecting) return;

                    const sectionId = entry.target.id;

                    elements.navLinks.forEach(link => {
                        link.classList.toggle(
                            "active",
                            link.getAttribute("href") === `#${sectionId}`
                        );
                    });
                });
            },
            { threshold: 0.25 }
        );

        sections.forEach(section => observer.observe(section));
    }
}


/* ==========================================================
   09. API CONNECTION
========================================================== */

function initializeAPIStatus() {
    checkAPIConnection();
    setInterval(checkAPIConnection, 15000);
}


async function checkAPIConnection() {

    try {
        const response = await fetch(
            `${CONFIG.API_URL}${CONFIG.HEALTH_ENDPOINT}`,
            {
                method: "GET",
                signal: AbortSignal.timeout(5000)
            }
        );

        if (!response.ok) {
            throw new Error("API unavailable");
        }

        setAPIStatus(true);

    } catch (error) {
        setAPIStatus(false);
    }
}


function setAPIStatus(isOnline) {

    const statusText = isOnline ? "API ONLINE" : "API OFFLINE";
    const statusClass = isOnline ? "online" : "offline";

    [
        elements.apiStatusDot,
        elements.topApiDot
    ].forEach(dot => {
        if (!dot) return;

        dot.classList.remove("online", "offline");
        dot.classList.add(statusClass);
    });

    if (elements.apiStatusText) {
        elements.apiStatusText.textContent = statusText;
    }

    if (elements.topApiStatus) {
        elements.topApiStatus.textContent =
            isOnline ? "CONNECTED" : "DISCONNECTED";
    }

    if (elements.modelStatus) {
        elements.modelStatus.textContent =
            isOnline ? "READY" : "OFFLINE";
    }
}


/* ==========================================================
   10. IMAGE UPLOAD
========================================================== */

function initializeUpload() {

    if (!elements.imageInput) return;

    elements.uploadButton?.addEventListener("click", event => {
        event.stopPropagation();
        elements.imageInput.click();
    });

    elements.uploadArea?.addEventListener("click", () => {
        elements.imageInput.click();
    });

    elements.imageInput.addEventListener("change", event => {
        const file = event.target.files[0];

        if (file) handleSelectedFile(file);
    });

    elements.uploadArea?.addEventListener("dragover", event => {
        event.preventDefault();
        elements.uploadArea.classList.add("dragover");
    });

    elements.uploadArea?.addEventListener("dragleave", event => {
        event.preventDefault();
        elements.uploadArea.classList.remove("dragover");
    });

    elements.uploadArea?.addEventListener("drop", event => {
        event.preventDefault();

        elements.uploadArea.classList.remove("dragover");

        const file = event.dataTransfer.files[0];

        if (file) handleSelectedFile(file);
    });

    elements.removeImage?.addEventListener(
        "click",
        removeSelectedImage
    );

    elements.analyzeButton?.addEventListener(
        "click",
        analyzeImage
    );

    document.addEventListener("dragover", event => {
        event.preventDefault();
    });

    document.addEventListener("drop", event => {
        event.preventDefault();
    });
}


/* ==========================================================
   11. IMAGE VALIDATION
========================================================== */

function validateImage(file) {

    if (!CONFIG.ALLOWED_TYPES.includes(file.type)) {
        showToast("Format gambar harus JPG, PNG, atau WEBP.");
        return false;
    }

    if (file.size > CONFIG.MAX_FILE_SIZE) {
        showToast("Ukuran gambar maksimal 10 MB.");
        return false;
    }

    return true;
}


/* ==========================================================
   12. HANDLE SELECTED IMAGE
========================================================== */

function handleSelectedFile(file) {

    if (!validateImage(file)) return;

    selectedFile = file;

    if (previewURL) {
        URL.revokeObjectURL(previewURL);
    }

    previewURL = URL.createObjectURL(file);

    if (elements.imagePreview) {
        elements.imagePreview.src = previewURL;
    }

    if (elements.uploadArea) {
        elements.uploadArea.hidden = true;
    }

    if (elements.previewArea) {
        elements.previewArea.hidden = false;
    }

    if (elements.fileName) {
        elements.fileName.textContent = file.name;
    }

    if (elements.removeImage) {
        elements.removeImage.hidden = false;
    }

    if (elements.analyzeButton) {
        elements.analyzeButton.disabled = false;
    }

    resetResult();

    if (elements.classifierStatus) {
        elements.classifierStatus.textContent =
            "IMAGE READY — WAITING FOR ANALYSIS";
    }

    showToast("Gambar berhasil dipilih.");
}


/* ==========================================================
   13. REMOVE SELECTED IMAGE
========================================================== */

function removeSelectedImage() {

    if (isAnalyzing) return;

    selectedFile = null;

    if (previewURL) {
        URL.revokeObjectURL(previewURL);
        previewURL = null;
    }

    if (elements.imageInput) {
        elements.imageInput.value = "";
    }

    if (elements.imagePreview) {
        elements.imagePreview.removeAttribute("src");
    }

    if (elements.uploadArea) {
        elements.uploadArea.hidden = false;
    }

    if (elements.previewArea) {
        elements.previewArea.hidden = true;
    }

    if (elements.removeImage) {
        elements.removeImage.hidden = true;
    }

    if (elements.fileName) {
        elements.fileName.textContent = "No image selected";
    }

    if (elements.analyzeButton) {
        elements.analyzeButton.disabled = true;
    }

    if (elements.classifierStatus) {
        elements.classifierStatus.textContent =
            "SYSTEM READY — WAITING FOR IMAGE";
    }

    resetResult();

    showToast("Gambar berhasil dihapus.");
}


/* ==========================================================
   14. RESET RESULT
========================================================== */

function resetResult() {

    if (elements.resultEmpty) {
        elements.resultEmpty.hidden = false;
    }

    if (elements.resultContent) {
        elements.resultContent.hidden = true;
    }

    if (elements.resultStatus) {
        elements.resultStatus.textContent = "WAITING FOR ANALYSIS";
        elements.resultStatus.className = "result-status";
    }

    if (elements.predictionResult) {
        elements.predictionResult.textContent = "—";
    }

    if (elements.confidenceValue) {
        elements.confidenceValue.textContent = "0.00%";
    }

    if (elements.confidenceFill) {
        elements.confidenceFill.style.width = "0%";
    }

    if (elements.probabilityList) {
        elements.probabilityList.innerHTML = `
            <div class="probability-empty">
                Probability data will appear after image analysis.
            </div>
        `;
    }
}


/* ==========================================================
   15. ANALYZE IMAGE
========================================================== */


async function analyzeImage() {

    if (!selectedFile || isAnalyzing) return;

    isAnalyzing = true;
    setAnalyzingState(true);

    const fileForAnalysis = selectedFile;

    startScanner();

    try {

        const formData = new FormData();
        formData.append("file", fileForAnalysis);

        if (elements.classifierStatus) {
            elements.classifierStatus.textContent =
                "SENDING IMAGE TO PALMCLASS API...";
        }

        if (elements.resultStatus) {
            elements.resultStatus.textContent = "ANALYZING IMAGE...";
            elements.resultStatus.className = "result-status";
        }

        updateScannerStage(
            0,
            10,
            "IMAGE INPUT READY — SENDING TO BACKEND"
        );

        const response = await fetch(
            `${CONFIG.API_URL}${CONFIG.PREDICT_ENDPOINT}`,
            {
                method: "POST",
                body: formData
            }
        );

        if (!response.ok) {
            let errorData = {};

            try {
                errorData = await response.json();
            } catch (_) {}

            throw new Error(
                errorData.detail ||
                errorData.message ||
                `API ERROR: ${response.status}`
            );
        }

        updateScannerStage(
            1,
            35,
            "BACKEND RESPONSE RECEIVED — PROCESSING RESULT"
        );

        const data = await response.json();

        if (data.success === false) {
            throw new Error(
                data.message || "Prediction failed."
            );
        }

        updateScannerStage(
            2,
            75,
            "MODEL RESPONSE RECEIVED — VALIDATING PREDICTION"
        );

        if (!data.prediction) {
            throw new Error(
                "Prediction data tidak ditemukan dari API."
            );
        }

        updateScannerStage(
            3,
            90,
            "CLASSIFICATION RESULT RECEIVED"
        );

        displayPrediction(data);

        const historyId = saveHistory(
            data,
            fileForAnalysis.name
        );

        try {

            await saveImageToDatabase(
                historyId,
                fileForAnalysis
            );

        } catch (storageError) {

            console.error(
                "Image storage error:",
                storageError
            );

            showToast(
                "Gambar tidak tersimpan untuk laporan individual."
            );
        }

        renderHistory();
        updateReportSelector();

        stopScanner(true);

        showToast("Klasifikasi berhasil dilakukan.");

        if (elements.classifierStatus) {
            elements.classifierStatus.textContent =
                "ANALYSIS COMPLETED SUCCESSFULLY";
        }

    } catch (error) {

        console.error("PALMCLASS ERROR:", error);

        stopScanner(false);

        showError(error.message);

    } finally {

        isAnalyzing = false;
        setAnalyzingState(false);
    }
}



/* ==========================================================
   16. ANALYZING BUTTON STATE
========================================================== */

function setAnalyzingState(loading) {

    if (!elements.analyzeButton) return;

    elements.analyzeButton.disabled = loading || !selectedFile;

    const buttonText =
        elements.analyzeButton.querySelector("span:first-child");

    if (buttonText) {
        buttonText.textContent = loading
            ? "ANALYZING IMAGE..."
            : "ANALYZE IMAGE";
    }
}


/* ==========================================================
   17. FORMAT CONFIDENCE
========================================================== */

function normalizePercentage(value) {

    let number = Number(value);

    if (!Number.isFinite(number)) return 0;

    if (number >= 0 && number <= 1) {
        number *= 100;
    }

    return Math.min(100, Math.max(0, number));
}


function formatPercentage(value) {
    return `${normalizePercentage(value).toFixed(2)}%`;
}


/* ==========================================================
   18. DISPLAY PREDICTION
========================================================== */

function displayPrediction(data) {

    const prediction = data.prediction;
    const confidence = normalizePercentage(data.confidence);

    if (!prediction) {
        throw new Error(
            "Prediction data tidak ditemukan dari API."
        );
    }

    if (elements.resultEmpty) {
        elements.resultEmpty.hidden = true;
    }

    if (elements.resultContent) {
        elements.resultContent.hidden = false;
    }

    if (elements.predictionResult) {
        elements.predictionResult.textContent =
            formatClassName(prediction);
    }

    if (elements.confidenceValue) {
        elements.confidenceValue.textContent =
            formatPercentage(data.confidence);
    }

    if (elements.confidenceFill) {
        requestAnimationFrame(() => {
            elements.confidenceFill.style.width =
                `${confidence}%`;
        });
    }

    if (elements.resultStatus) {
        elements.resultStatus.textContent =
            "CLASSIFICATION COMPLETED";

        elements.resultStatus.className =
            "result-status success";
    }

    displayProbabilities(data.probabilities);
}


/* ==========================================================
   19. FORMAT CLASS NAME
========================================================== */

function formatClassName(className) {

    return String(className)
        .replaceAll("_", " ")
        .replace(/\b\w/g, character => character.toUpperCase());
}


/* ==========================================================
   20. DISPLAY PROBABILITIES
========================================================== */

function displayProbabilities(probabilities) {

    if (!elements.probabilityList) return;

    if (!probabilities || typeof probabilities !== "object") {
        elements.probabilityList.innerHTML = `
            <div class="probability-empty">
                Probability data is unavailable.
            </div>
        `;
        return;
    }

    let entries = [];

    if (Array.isArray(probabilities)) {

        entries = probabilities.map((item, index) => {

            if (item && typeof item === "object") {
                return [
                    item.class ||
                    item.label ||
                    item.name ||
                    `Class ${index + 1}`,

                    item.probability ??
                    item.confidence ??
                    item.value ??
                    0
                ];
            }

            return [`Class ${index + 1}`, item];
        });

    } else {
        entries = Object.entries(probabilities);
    }

    if (entries.length === 0) {
        elements.probabilityList.innerHTML = `
            <div class="probability-empty">
                No probability information available.
            </div>
        `;
        return;
    }

    elements.probabilityList.innerHTML = "";

    entries.forEach(([className, value]) => {

        const percentage = normalizePercentage(value);

        const item = document.createElement("div");
        item.className = "probability-item";

        const heading = document.createElement("div");
        heading.className = "probability-heading";

        const name = document.createElement("span");
        name.className = "probability-name";
        name.textContent = formatClassName(className);

        const valueText = document.createElement("span");
        valueText.className = "probability-value";
        valueText.textContent = formatPercentage(value);

        heading.append(name, valueText);

        const track = document.createElement("div");
        track.className = "probability-track";

        const fill = document.createElement("div");
        fill.className = "probability-fill";
        fill.style.width = "0%";

        track.appendChild(fill);
        item.append(heading, track);

        elements.probabilityList.appendChild(item);

        requestAnimationFrame(() => {
            fill.style.width = `${percentage}%`;
        });
    });
}


/* ==========================================================
   21. ERROR HANDLING
========================================================== */

function showError(message) {

    if (elements.resultStatus) {
        elements.resultStatus.textContent =
            "CLASSIFICATION FAILED";

        elements.resultStatus.className =
            "result-status error";
    }

    if (elements.classifierStatus) {
        elements.classifierStatus.textContent =
            "ERROR — PLEASE TRY AGAIN";
    }

    showToast(message || "Terjadi kesalahan saat klasifikasi.");
}


/* ==========================================================
   22. IMAGE DATABASE — INDEXEDDB
========================================================== */

function openImageDatabase() {

    return new Promise((resolve, reject) => {

        if (!("indexedDB" in window)) {
            reject(new Error("Browser tidak mendukung IndexedDB."));
            return;
        }

        const request = indexedDB.open(IMAGE_DB_NAME, 1);

        request.onupgradeneeded = () => {

            const db = request.result;

            if (!db.objectStoreNames.contains(IMAGE_STORE_NAME)) {
                db.createObjectStore(IMAGE_STORE_NAME);
            }
        };

        request.onsuccess = () => resolve(request.result);
        request.onerror = () => reject(request.error);
    });
}


async function saveImageToDatabase(id, file) {

    const db = await openImageDatabase();

    return new Promise((resolve, reject) => {

        const transaction = db.transaction(
            IMAGE_STORE_NAME,
            "readwrite"
        );

        transaction.objectStore(IMAGE_STORE_NAME).put(file, id);

        transaction.oncomplete = () => {
            db.close();
            resolve(true);
        };

        transaction.onerror = () => {
            db.close();
            reject(transaction.error);
        };

        transaction.onabort = () => {
            db.close();
            reject(transaction.error);
        };
    });
}


async function getImageFromDatabase(id) {

    const db = await openImageDatabase();

    return new Promise((resolve, reject) => {

        const transaction = db.transaction(
            IMAGE_STORE_NAME,
            "readonly"
        );

        const request = transaction
            .objectStore(IMAGE_STORE_NAME)
            .get(id);

        request.onsuccess = () => {
            db.close();
            resolve(request.result || null);
        };

        request.onerror = () => {
            db.close();
            reject(request.error);
        };
    });
}


async function deleteImageFromDatabase(id) {

    const db = await openImageDatabase();

    return new Promise((resolve, reject) => {

        const transaction = db.transaction(
            IMAGE_STORE_NAME,
            "readwrite"
        );

        transaction.objectStore(IMAGE_STORE_NAME).delete(id);

        transaction.oncomplete = () => {
            db.close();
            resolve(true);
        };

        transaction.onerror = () => {
            db.close();
            reject(transaction.error);
        };
    });
}


async function clearImageDatabase() {

    const db = await openImageDatabase();

    return new Promise((resolve, reject) => {

        const transaction = db.transaction(
            IMAGE_STORE_NAME,
            "readwrite"
        );

        transaction.objectStore(IMAGE_STORE_NAME).clear();

        transaction.oncomplete = () => {
            db.close();
            resolve(true);
        };

        transaction.onerror = () => {
            db.close();
            reject(transaction.error);
        };
    });
}


/* ==========================================================
   23. HISTORY STORAGE
========================================================== */

function getHistory() {

    try {

        const history = localStorage.getItem(CONFIG.HISTORY_KEY);

        const parsed = history ? JSON.parse(history) : [];

        return Array.isArray(parsed) ? parsed : [];

    } catch (error) {

        console.error("History read error:", error);

        return [];
    }
}


function saveHistory(data, filename) {

    const history = getHistory();

    const record = {

        id: Date.now(),

        filename: filename,

        prediction: data.prediction,

        confidence: normalizePercentage(data.confidence),

        probabilities: data.probabilities || {},

        timestamp: new Date().toISOString()
    };

    history.unshift(record);

    const limitedHistory = history.slice(
        0,
        CONFIG.MAX_HISTORY
    );

    localStorage.setItem(
        CONFIG.HISTORY_KEY,
        JSON.stringify(limitedHistory)
    );

    // Remove images belonging to records outside the limit.
    const retainedIds = new Set(
        limitedHistory.map(item => String(item.id))
    );

    history.slice(CONFIG.MAX_HISTORY).forEach(record => {
        if (!retainedIds.has(String(record.id))) {
            deleteImageFromDatabase(record.id).catch(console.error);
        }
    });

    return record.id;
}


/* ==========================================================
   24. RENDER HISTORY
========================================================== */

function initializeHistory() {

    renderHistory();

    elements.clearHistory?.addEventListener(
        "click",
        clearAllHistory
    );
}


function renderHistory() {

    if (!elements.historyList) return;

    const history = getHistory();

    if (elements.historyCount) {
        elements.historyCount.textContent =
            `${history.length} RECORDS`;
    }

    if (history.length === 0) {

        elements.historyList.innerHTML = `
            <tr>
                <td colspan="5" class="history-empty">
                    NO CLASSIFICATION HISTORY YET
                </td>
            </tr>
        `;

        return;
    }

    elements.historyList.innerHTML = "";

    history.forEach((record, index) => {

        const row = document.createElement("tr");

        const cells = [
            String(index + 1).padStart(2, "0"),
            record.filename || "-",
            formatClassName(record.prediction || "-"),
            `${Number(record.confidence || 0).toFixed(2)}%`,
            formatHistoryDate(record.timestamp)
        ];

        cells.forEach(value => {

            const cell = document.createElement("td");
            cell.textContent = value;

            row.appendChild(cell);
        });

        elements.historyList.appendChild(row);
    });
}


/* ==========================================================
   25. FORMAT HISTORY DATE
========================================================== */

function formatHistoryDate(timestamp) {

    const date = new Date(timestamp);

    if (Number.isNaN(date.getTime())) return "-";

    return new Intl.DateTimeFormat(
        "id-ID",
        {
            day: "2-digit",
            month: "short",
            year: "numeric",
            hour: "2-digit",
            minute: "2-digit"
        }
    ).format(date);
}


/* ==========================================================
   26. CLEAR HISTORY
========================================================== */

async function clearAllHistory() {

    const history = getHistory();

    if (history.length === 0) {
        showToast("Riwayat masih kosong.");
        return;
    }

    const confirmation = confirm(
        "Hapus seluruh riwayat klasifikasi dan gambar tersimpan?"
    );

    if (!confirmation) return;

    try {

        localStorage.removeItem(CONFIG.HISTORY_KEY);

        await clearImageDatabase();

        renderHistory();
        updateReportSelector();

        showToast("Seluruh riwayat dan gambar berhasil dihapus.");

    } catch (error) {

        console.error("Clear history error:", error);

        showToast("Riwayat dihapus, tetapi sebagian gambar gagal dihapus.");
        renderHistory();
    }
}


/* ==========================================================
   27. LOAD PDF LIBRARY
========================================================== */

let pdfLibraryPromise = null;

function loadPDFLibrary() {

    if (window.jspdf?.jsPDF) {
        return Promise.resolve(window.jspdf.jsPDF);
    }

    if (pdfLibraryPromise) {
        return pdfLibraryPromise;
    }

    pdfLibraryPromise = new Promise((resolve, reject) => {

        const script = document.createElement("script");

        script.src = CONFIG.PDF_LIBRARY_URL;
        script.async = true;

        script.onload = () => {

            if (window.jspdf?.jsPDF) {
                resolve(window.jspdf.jsPDF);
            } else {
                reject(new Error("Library PDF gagal dimuat."));
            }
        };

        script.onerror = () => {
            pdfLibraryPromise = null;
            reject(new Error("Tidak dapat mengakses library PDF. Periksa internet."));
        };

        document.head.appendChild(script);
    });

    return pdfLibraryPromise;
}


/* ==========================================================
   28. REPORT INTERFACE
========================================================== */

function initializeReports() {

    if (document.getElementById("palm-report-panel")) {
        updateReportSelector();
        return;
    }

    const panel = document.createElement("section");

    panel.id = "palm-report-panel";

    panel.style.cssText = `
        margin: 30px 0;
        padding: 24px;
        background: #F7F4EA;
        color: #171914;
        border: 2px solid #171914;
        box-shadow: 5px 5px 0 #171914;
        border-radius: 8px;
        font-family: inherit;
    `;

    panel.innerHTML = `
        <div style="display:flex;justify-content:space-between;align-items:center;gap:12px;flex-wrap:wrap;margin-bottom:18px;">
            <div>
                <div style="font-size:11px;font-weight:700;letter-spacing:2px;">
                    PALMCLASS DOCUMENTATION
                </div>
                <h2 style="margin:6px 0;font-size:24px;">
                    Classification Reports
                </h2>
                <p style="margin:0;font-size:13px;color:#666;">
                    Generate and download your classification reports.
                </p>
            </div>
            <div style="font-size:12px;font-weight:700;">
                PDF REPORT SYSTEM
            </div>
        </div>

        <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(210px,1fr));gap:14px;">

            <div style="padding:16px;border:1.5px solid #171914;background:white;border-radius:6px;">
                <div style="font-size:12px;font-weight:700;margin-bottom:10px;">
                    01 — INDIVIDUAL REPORT
                </div>

                <select id="pdf-record-select"
                    style="width:100%;padding:10px;border:1px solid #171914;margin-bottom:10px;background:white;color:#171914;">
                    <option value="">Select detection history</option>
                </select>

                <button id="pdf-individual-button"
                    style="width:100%;padding:11px;background:#D9F36A;color:#171914;border:1.5px solid #171914;font-weight:700;cursor:pointer;">
                    DOWNLOAD INDIVIDUAL PDF
                </button>
            </div>

            <div style="padding:16px;border:1.5px solid #171914;background:white;border-radius:6px;">
                <div style="font-size:12px;font-weight:700;margin-bottom:10px;">
                    02 — OVERALL REPORT
                </div>

                <p style="font-size:12px;color:#666;min-height:36px;">
                    Complete history of all saved classifications.
                </p>

                <button id="pdf-overall-button"
                    style="width:100%;padding:11px;background:#D9D0ED;color:#171914;border:1.5px solid #171914;font-weight:700;cursor:pointer;">
                    DOWNLOAD OVERALL PDF
                </button>
            </div>

            <div style="padding:16px;border:1.5px solid #171914;background:white;border-radius:6px;">
                <div style="font-size:12px;font-weight:700;margin-bottom:10px;">
                    03 — STATISTICAL REPORT
                </div>

                <p style="font-size:12px;color:#666;min-height:36px;">
                    Classification totals and confidence statistics.
                </p>

                <button id="pdf-statistics-button"
                    style="width:100%;padding:11px;background:#F3A45C;color:#171914;border:1.5px solid #171914;font-weight:700;cursor:pointer;">
                    DOWNLOAD STATISTICS PDF
                </button>
            </div>

        </div>

        <div id="pdf-report-status"
            style="font-size:12px;margin-top:15px;color:#666;"
            aria-live="polite">
            Ready to generate reports.
        </div>
    `;

    const historySection =
        elements.historyList?.closest(".page-section") ||
        elements.historyList?.parentElement;

    if (historySection) {
        historySection.appendChild(panel);
    } else {
        document.body.appendChild(panel);
    }

    document.getElementById("pdf-individual-button")
        ?.addEventListener("click", generateIndividualPDF);

    document.getElementById("pdf-overall-button")
        ?.addEventListener("click", generateOverallPDF);

    document.getElementById("pdf-statistics-button")
        ?.addEventListener("click", generateStatisticsPDF);

    updateReportSelector();
}


/* ==========================================================
   29. UPDATE REPORT SELECTOR
========================================================== */

function updateReportSelector() {

    const selector = document.getElementById("pdf-record-select");

    if (!selector) return;

    const history = getHistory();

    selector.innerHTML = `
        <option value="">Select detection history</option>
    `;

    history.forEach(record => {

        const option = document.createElement("option");

        option.value = String(record.id);

        option.textContent =
            `${record.filename} — ${formatClassName(record.prediction)}`;

        selector.appendChild(option);
    });
}


/* ==========================================================
   30. PDF HELPERS
========================================================== */

function setPDFStatus(message) {

    const status = document.getElementById("pdf-report-status");

    if (status) {
        status.textContent = message;
    }
}


function safeFilename(value) {

    return String(value || "report")
        .replace(/[<>:"/\\|?*\x00-\x1F]/g, "_")
        .replace(/\s+/g, "_")
        .slice(0, 80);
}


function createPDFDocument(jsPDF) {

    const pdf = new jsPDF({
        orientation: "portrait",
        unit: "mm",
        format: "a4"
    });

    pdf.setProperties({
        title: "PALMCLASS V2 Classification Report",
        subject: "Palm image classification",
        author: "PALMCLASS V2",
        creator: "PALMCLASS AI Dashboard"
    });

    return pdf;
}


function pdfHeader(pdf, title, subtitle) {

    const pageWidth = pdf.internal.pageSize.getWidth();

    pdf.setFillColor(25, 59, 44);
    pdf.rect(0, 0, pageWidth, 39, "F");

    pdf.setTextColor(217, 243, 106);
    pdf.setFont("helvetica", "bold");
    pdf.setFontSize(10);

    pdf.text("PALMCLASS V2", 15, 13);

    pdf.setTextColor(255, 255, 255);
    pdf.setFontSize(19);

    pdf.text(title, 15, 24);

    pdf.setTextColor(230, 230, 230);
    pdf.setFont("helvetica", "normal");
    pdf.setFontSize(9);

    pdf.text(subtitle, 15, 32);

    pdf.setTextColor(23, 25, 20);
}


function pdfSectionTitle(pdf, title, y) {

    pdf.setFillColor(217, 243, 106);
    pdf.rect(15, y - 5, 180, 9, "F");

    pdf.setFont("helvetica", "bold");
    pdf.setFontSize(10);
    pdf.setTextColor(23, 25, 20);

    pdf.text(title, 18, y + 1);

    return y + 11;
}


function pdfText(pdf, label, value, y) {

    pdf.setFont("helvetica", "bold");
    pdf.setFontSize(9);
    pdf.setTextColor(80, 80, 80);

    pdf.text(`${label}:`, 18, y);

    pdf.setFont("helvetica", "normal");
    pdf.setTextColor(23, 25, 20);

    const content = String(value ?? "-");

    pdf.text(
        pdf.splitTextToSize(content, 125),
        65,
        y
    );

    return y + 7;
}


function pdfFooter(pdf) {

    const pageCount = pdf.internal.getNumberOfPages();

    for (let page = 1; page <= pageCount; page++) {

        pdf.setPage(page);

        const pageHeight = pdf.internal.pageSize.getHeight();
        const pageWidth = pdf.internal.pageSize.getWidth();

        pdf.setDrawColor(190, 190, 190);
        pdf.line(15, pageHeight - 15, pageWidth - 15, pageHeight - 15);

        pdf.setFont("helvetica", "normal");
        pdf.setFontSize(8);
        pdf.setTextColor(110, 110, 110);

        pdf.text(
            "PALMCLASS V2 | AI Image Classification",
            15,
            pageHeight - 9
        );

        pdf.text(
            `Page ${page} of ${pageCount}`,
            pageWidth - 15,
            pageHeight - 9,
            { align: "right" }
        );
    }
}


function savePDF(pdf, filename) {

    pdfFooter(pdf);

    pdf.save(filename);
}


/* ==========================================================
   31. IMAGE CONVERSION FOR PDF
========================================================== */

function blobToDataURL(blob) {

    return new Promise((resolve, reject) => {

        const reader = new FileReader();

        reader.onload = () => resolve(reader.result);
        reader.onerror = () => reject(reader.error);

        reader.readAsDataURL(blob);
    });
}


async function addImageToPDF(pdf, record, y) {

    try {

        const imageBlob = await getImageFromDatabase(record.id);

        if (!imageBlob) {

            pdf.setFont("helvetica", "italic");
            pdf.setFontSize(9);
            pdf.setTextColor(120, 120, 120);

            pdf.text(
                "Original image is not available in local storage.",
                18,
                y + 8
            );

            return y + 16;
        }

        const dataURL = await blobToDataURL(imageBlob);

        const imageType = imageBlob.type === "image/png"
            ? "PNG"
            : "JPEG";

        const properties = pdf.getImageProperties(dataURL);

        const maxWidth = 100;
        const maxHeight = 72;

        const ratio = Math.min(
            maxWidth / properties.width,
            maxHeight / properties.height
        );

        const width = properties.width * ratio;
        const height = properties.height * ratio;

        pdf.addImage(
            dataURL,
            imageType,
            18,
            y,
            width,
            height
        );

        return y + height + 8;

    } catch (error) {

        console.error("PDF image error:", error);

        pdf.setFontSize(9);
        pdf.text("Image could not be loaded.", 18, y + 8);

        return y + 16;
    }
}


/* ==========================================================
   32. PROBABILITY PDF
========================================================== */

function addProbabilitiesToPDF(pdf, probabilities, startY) {

    let y = startY;

    y = pdfSectionTitle(
        pdf,
        "CLASS PROBABILITY DISTRIBUTION",
        y
    );

    let entries = [];

    if (Array.isArray(probabilities)) {

        entries = probabilities.map((item, index) => {

            if (item && typeof item === "object") {

                return [
                    item.class ||
                    item.label ||
                    item.name ||
                    `Class ${index + 1}`,

                    item.probability ??
                    item.confidence ??
                    item.value ??
                    0
                ];
            }

            return [`Class ${index + 1}`, item];
        });

    } else if (probabilities && typeof probabilities === "object") {

        entries = Object.entries(probabilities);
    }

    if (entries.length === 0) {

        pdf.setFont("helvetica", "normal");
        pdf.setFontSize(9);

        pdf.text("Probability data unavailable.", 18, y);

        return y + 10;
    }

    entries.forEach(([className, value]) => {

        if (y > 265) {
            pdf.addPage();
            y = 20;
        }

        const percentage = normalizePercentage(value);

        pdf.setFont("helvetica", "normal");
        pdf.setFontSize(9);
        pdf.setTextColor(23, 25, 20);

        pdf.text(
            formatClassName(className),
            18,
            y
        );

        pdf.text(
            formatPercentage(value),
            190,
            y,
            { align: "right" }
        );

        pdf.setFillColor(225, 225, 225);
        pdf.rect(18, y + 3, 172, 4, "F");

        pdf.setFillColor(25, 59, 44);
        pdf.rect(
            18,
            y + 3,
            172 * percentage / 100,
            4,
            "F"
        );

        y += 13;
    });

    return y + 4;
}


/* ==========================================================
   33. INDIVIDUAL PDF REPORT
========================================================== */

async function generateIndividualPDF() {

    const selector = document.getElementById("pdf-record-select");

    const selectedId = selector?.value;

    if (!selectedId) {
        showToast("Pilih riwayat deteksi terlebih dahulu.");
        return;
    }

    const record = getHistory().find(
        item => String(item.id) === String(selectedId)
    );

    if (!record) {
        showToast("Data riwayat tidak ditemukan.");
        return;
    }

    try {

        setPDFStatus("Generating individual PDF...");

        const jsPDF = await loadPDFLibrary();

        const pdf = createPDFDocument(jsPDF);

        pdfHeader(
            pdf,
            "Individual Classification Report",
            "Detailed image classification result"
        );

        let y = 51;

        y = pdfSectionTitle(pdf, "ANALYSIS INFORMATION", y);

        y = pdfText(pdf, "File name", record.filename, y);
        y = pdfText(pdf, "Prediction", formatClassName(record.prediction), y);
        y = pdfText(pdf, "Confidence", formatPercentage(record.confidence), y);
        y = pdfText(pdf, "Date", formatHistoryDate(record.timestamp), y);

        y += 4;

        y = pdfSectionTitle(pdf, "ORIGINAL IMAGE", y);

        y = await addImageToPDF(pdf, record, y);

        if (y > 225) {
            pdf.addPage();
            y = 20;
        }

        y = addProbabilitiesToPDF(
            pdf,
            record.probabilities,
            y
        );

        if (y > 255) {
            pdf.addPage();
            y = 20;
        }

        y = pdfSectionTitle(pdf, "MODEL INFORMATION", y);

        y = pdfText(pdf, "Model", "EfficientNetB0", y);
        y = pdfText(pdf, "Input size", "224 x 224 pixels", y);
        y = pdfText(pdf, "Classes", "Fruit, Leaf, Stem", y);

        pdf.setFont("helvetica", "italic");
        pdf.setFontSize(8);
        pdf.setTextColor(110, 110, 110);

        pdf.text(
            "This document contains an AI-generated classification result.",
            18,
            Math.min(y + 5, 280)
        );

        savePDF(
            pdf,
            `PALMCLASS_Individual_${safeFilename(record.filename)}.pdf`
        );

        setPDFStatus("Individual PDF successfully generated.");

        showToast("Laporan individual berhasil dibuat.");

    } catch (error) {

        console.error("Individual PDF error:", error);

        setPDFStatus("Failed to generate individual PDF.");

        showToast(error.message || "Gagal membuat PDF.");
    }
}


/* ==========================================================
   34. OVERALL PDF REPORT
========================================================== */

async function generateOverallPDF() {

    const history = getHistory();

    if (history.length === 0) {
        showToast("Belum ada riwayat klasifikasi.");
        return;
    }

    try {

        setPDFStatus("Generating overall PDF...");

        const jsPDF = await loadPDFLibrary();

        const pdf = createPDFDocument(jsPDF);

        pdfHeader(
            pdf,
            "Overall Classification Report",
            "Complete classification history"
        );

        let y = 52;

        y = pdfSectionTitle(pdf, "REPORT SUMMARY", y);

        y = pdfText(pdf, "Total records", history.length, y);

        y = pdfText(
            pdf,
            "Generated",
            formatHistoryDate(new Date().toISOString()),
            y
        );

        y += 5;

        y = pdfSectionTitle(pdf, "CLASSIFICATION HISTORY", y);

        const columns = [
            { x: 18, label: "NO", width: 12 },
            { x: 31, label: "FILE NAME", width: 62 },
            { x: 96, label: "PREDICTION", width: 45 },
            { x: 144, label: "CONFIDENCE", width: 28 },
            { x: 175, label: "DATE", width: 25 }
        ];

        function drawTableHeader() {

            pdf.setFillColor(25, 59, 44);
            pdf.rect(15, y - 5, 180, 9, "F");

            pdf.setFont("helvetica", "bold");
            pdf.setFontSize(7);
            pdf.setTextColor(255, 255, 255);

            columns.forEach(column => {
                pdf.text(column.label, column.x, y + 1);
            });

            y += 10;
        }

        drawTableHeader();

        history.forEach((record, index) => {

            if (y > 275) {
                pdf.addPage();
                y = 20;
                drawTableHeader();
            }

            pdf.setFont("helvetica", "normal");
            pdf.setFontSize(7);
            pdf.setTextColor(23, 25, 20);

            const row = [
                String(index + 1),
                String(record.filename || "-").slice(0, 29),
                formatClassName(record.prediction || "-").slice(0, 22),
                formatPercentage(record.confidence),
                new Date(record.timestamp).toLocaleDateString("id-ID")
            ];

            columns.forEach((column, i) => {
                pdf.text(
                    row[i],
                    column.x,
                    y
                );
            });

            pdf.setDrawColor(225, 225, 225);
            pdf.line(15, y + 3, 195, y + 3);

            y += 9;
        });

        savePDF(pdf, "PALMCLASS_Overall_Report.pdf");

        setPDFStatus("Overall PDF successfully generated.");

        showToast("Laporan keseluruhan berhasil dibuat.");

    } catch (error) {

        console.error("Overall PDF error:", error);

        setPDFStatus("Failed to generate overall PDF.");

        showToast(error.message || "Gagal membuat PDF.");
    }
}


/* ==========================================================
   35. STATISTICS CALCULATION
========================================================== */

function calculateStatistics(history) {

    const classes = [
        "BUAH_SAWIT",
        "DAUN_SAWIT",
        "BATANG_SAWIT"
    ];

    const counts = {};

    classes.forEach(className => {
        counts[className] = 0;
    });

    let totalConfidence = 0;

    history.forEach(record => {

        const prediction = String(record.prediction || "")
            .toUpperCase()
            .replace(/\s+/g, "_");

        if (Object.prototype.hasOwnProperty.call(counts, prediction)) {
            counts[prediction]++;
        }

        totalConfidence += normalizePercentage(record.confidence);
    });

    const total = history.length;

    const averageConfidence = total > 0
        ? totalConfidence / total
        : 0;

    return {
        total,
        counts,
        averageConfidence
    };
}


/* ==========================================================
   36. STATISTICAL PDF REPORT
========================================================== */

async function generateStatisticsPDF() {

    const history = getHistory();

    if (history.length === 0) {
        showToast("Belum ada data statistik.");
        return;
    }

    try {

        setPDFStatus("Generating statistical PDF...");

        const jsPDF = await loadPDFLibrary();

        const pdf = createPDFDocument(jsPDF);

        pdfHeader(
            pdf,
            "Classification Statistics",
            "Statistical summary of palm image classification"
        );

        const stats = calculateStatistics(history);

        let y = 52;

        y = pdfSectionTitle(pdf, "GENERAL STATISTICS", y);

        y = pdfText(pdf, "Total classifications", stats.total, y);

        y = pdfText(
            pdf,
            "Average confidence",
            formatPercentage(stats.averageConfidence),
            y
        );

        y = pdfText(
            pdf,
            "Report generated",
            formatHistoryDate(new Date().toISOString()),
            y
        );

        y += 5;

        y = pdfSectionTitle(pdf, "CLASS DISTRIBUTION", y);

        Object.entries(stats.counts).forEach(([className, count]) => {

            const percentage = stats.total > 0
                ? (count / stats.total) * 100
                : 0;

            pdf.setFont("helvetica", "bold");
            pdf.setFontSize(9);
            pdf.setTextColor(23, 25, 20);

            pdf.text(formatClassName(className), 18, y);

            pdf.text(
                `${count} (${percentage.toFixed(2)}%)`,
                190,
                y,
                { align: "right" }
            );

            pdf.setFillColor(225, 225, 225);
            pdf.rect(18, y + 3, 172, 5, "F");

            pdf.setFillColor(25, 59, 44);
            pdf.rect(
                18,
                y + 3,
                172 * percentage / 100,
                5,
                "F"
            );

            y += 17;
        });

        y += 5;

        y = pdfSectionTitle(pdf, "CONFIDENCE SUMMARY", y);

        const confidenceValues = history.map(record =>
            normalizePercentage(record.confidence)
        );

        const highestConfidence = Math.max(...confidenceValues);
        const lowestConfidence = Math.min(...confidenceValues);

        y = pdfText(
            pdf,
            "Highest confidence",
            formatPercentage(highestConfidence),
            y
        );

        y = pdfText(
            pdf,
            "Lowest confidence",
            formatPercentage(lowestConfidence),
            y
        );

        y += 5;

        y = pdfSectionTitle(pdf, "MODEL INFORMATION", y);

        y = pdfText(pdf, "Architecture", "EfficientNetB0", y);
        y = pdfText(pdf, "Input dimensions", "224 x 224 pixels", y);
        y = pdfText(pdf, "Classification classes", "3 classes", y);

        pdf.setFont("helvetica", "italic");
        pdf.setFontSize(8);
        pdf.setTextColor(110, 110, 110);

        pdf.text(
            "Statistics are calculated from records currently saved in this browser.",
            18,
            Math.min(y + 5, 280)
        );

        savePDF(pdf, "PALMCLASS_Statistical_Report.pdf");

        setPDFStatus("Statistical PDF successfully generated.");

        showToast("Laporan statistik berhasil dibuat.");

    } catch (error) {

        console.error("Statistics PDF error:", error);

        setPDFStatus("Failed to generate statistical PDF.");

        showToast(error.message || "Gagal membuat PDF.");
    }
}


/* ==========================================================
   37. TOAST NOTIFICATION
========================================================== */

function showToast(message) {

    if (!elements.toast) return;

    if (elements.toastMessage) {
        elements.toastMessage.textContent = message;
    }

    elements.toast.classList.add("show");

    clearTimeout(toastTimer);

    toastTimer = setTimeout(() => {
        elements.toast.classList.remove("show");
    }, 3000);
}


/* ==========================================================
   38. CLEANUP
========================================================== */

window.addEventListener("beforeunload", () => {

    if (previewURL) {
        URL.revokeObjectURL(previewURL);
    }
});


/* ==========================================================
   END OF PALMCLASS V2 JAVASCRIPT
========================================================== */
