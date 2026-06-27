import { removeBackground } from "https://esm.sh/@imgly/background-removal@1.5.6";

const fileInput = document.getElementById("fileInput");
const browseBtn = document.getElementById("browseBtn");
const dropzone = document.getElementById("dropzone");
const dropzoneEmpty = document.getElementById("dropzoneEmpty");
const canvasWrap = document.getElementById("canvasWrap");
const bgCanvas = document.getElementById("bgCanvas");
const subjectCanvas = document.getElementById("subjectCanvas");
const processingOverlay = document.getElementById("processingOverlay");
const processingLabel = document.getElementById("processingLabel");
const stageActions = document.getElementById("stageActions");
const resetBtn = document.getElementById("resetBtn");
const downloadBtn = document.getElementById("downloadBtn");
const rollTrack = document.getElementById("rollTrack");
const customColorInput = document.getElementById("customColor");
const customSwatchPreview = document.getElementById("customSwatchPreview");

let subjectImageBitmap = null; // cutout subject, transparent bg
let currentColor = "transparent";
let naturalWidth = 0, naturalHeight = 0;

function setProcessingLabel(text){ processingLabel.textContent = text; }

function openFilePicker(){ fileInput.click(); }
browseBtn.addEventListener("click", openFilePicker);

["dragenter","dragover"].forEach(evt=>{
  dropzone.addEventListener(evt, e=>{
    e.preventDefault();
    dropzone.classList.add("dragover");
  });
});
["dragleave","drop"].forEach(evt=>{
  dropzone.addEventListener(evt, e=>{
    e.preventDefault();
    dropzone.classList.remove("dragover");
  });
});
dropzone.addEventListener("drop", e=>{
  const file = e.dataTransfer.files?.[0];
  if(file) handleFile(file);
});
dropzone.addEventListener("click", e=>{
  if(!subjectImageBitmap && e.target === dropzoneEmpty) openFilePicker();
});
fileInput.addEventListener("change", ()=>{
  const file = fileInput.files?.[0];
  if(file) handleFile(file);
});

async function handleFile(file){
  if(!file.type.startsWith("image/")){
    alert("Please choose a PNG, JPG or WEBP image.");
    return;
  }

  dropzoneEmpty.hidden = true;
  canvasWrap.hidden = false;
  processingOverlay.hidden = false;
  setProcessingLabel("Loading the photo onto the table…");

  try{
    const sourceURL = URL.createObjectURL(file);
    const sourceImg = await loadImage(sourceURL);
    naturalWidth = sourceImg.naturalWidth;
    naturalHeight = sourceImg.naturalHeight;

    setProcessingLabel("Pulling the subject off the backdrop…");
    const resultBlob = await removeBackground(file, {
      progress: (key, current, total) => {
        if(total){
          setProcessingLabel(`Pulling the subject off the backdrop… ${Math.round((current/total)*100)}%`);
        }
      }
    });
    const resultURL = URL.createObjectURL(resultBlob);
    subjectImageBitmap = await loadImage(resultURL);

    sizeCanvases(naturalWidth, naturalHeight);
    paintComposite();

    processingOverlay.hidden = true;
    stageActions.hidden = false;
    URL.revokeObjectURL(sourceURL);
  }catch(err){
    console.error(err);
    setProcessingLabel("Couldn't process that photo — try a different file.");
    setTimeout(()=>{
      processingOverlay.hidden = true;
      resetStage();
    }, 2200);
  }
}

function loadImage(src){
  return new Promise((resolve,reject)=>{
    const img = new Image();
    img.onload = ()=>resolve(img);
    img.onerror = reject;
    img.src = src;
  });
}

function sizeCanvases(w,h){
  const maxDisplayHeight = 480;
  const scale = Math.min(1, maxDisplayHeight / h);
  const dw = Math.round(w*scale);
  const dh = Math.round(h*scale);

  [bgCanvas, subjectCanvas].forEach(c=>{
    c.width = w; c.height = h;
    c.style.width = dw+"px"; c.style.height = dh+"px";
  });
}

function paintComposite(){
  const bgCtx = bgCanvas.getContext("2d");
  bgCtx.clearRect(0,0,bgCanvas.width,bgCanvas.height);
  if(currentColor !== "transparent"){
    bgCtx.fillStyle = currentColor;
    bgCtx.fillRect(0,0,bgCanvas.width,bgCanvas.height);
  }

  const subCtx = subjectCanvas.getContext("2d");
  subCtx.clearRect(0,0,subjectCanvas.width,subjectCanvas.height);
  if(subjectImageBitmap){
    subCtx.drawImage(subjectImageBitmap, 0, 0, subjectCanvas.width, subjectCanvas.height);
  }
}

rollTrack.addEventListener("click", e=>{
  const btn = e.target.closest(".roll-swatch");
  if(!btn) return;
  setActiveSwatch(btn);
  currentColor = btn.dataset.color;
  paintComposite();
});

customColorInput.addEventListener("input", ()=>{
  currentColor = customColorInput.value;
  customSwatchPreview.style.background = currentColor;
  setActiveSwatch(null);
  paintComposite();
});

function setActiveSwatch(activeBtn){
  document.querySelectorAll(".roll-swatch").forEach(b=>b.classList.remove("active"));
  if(activeBtn) activeBtn.classList.add("active");
}

resetBtn.addEventListener("click", resetStage);

function resetStage(){
  subjectImageBitmap = null;
  currentColor = "transparent";
  fileInput.value = "";
  setActiveSwatch(document.querySelector('.roll-swatch[data-color="transparent"]'));
  canvasWrap.hidden = true;
  dropzoneEmpty.hidden = false;
  stageActions.hidden = true;
}

downloadBtn.addEventListener("click", ()=>{
  const exportCanvas = document.createElement("canvas");
  exportCanvas.width = naturalWidth;
  exportCanvas.height = naturalHeight;
  const ctx = exportCanvas.getContext("2d");

  if(currentColor !== "transparent"){
    ctx.fillStyle = currentColor;
    ctx.fillRect(0,0,exportCanvas.width, exportCanvas.height);
  }
  ctx.drawImage(subjectImageBitmap, 0, 0, exportCanvas.width, exportCanvas.height);

  exportCanvas.toBlob(blob=>{
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = currentColor === "transparent" ? "backdrop-cutout.png" : "backdrop-recolored.png";
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  }, "image/png");
});
