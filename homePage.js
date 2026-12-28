import { client } from "./website/blog/sanity.js";
import "./sponsor.js";

const query = `*[_type == "homePage"][0]{
  heroTitle,
  heroSubtitle,
  aboutTitle,
  aboutText,
  "galleryImages": galleryImages[].asset->url,
  promoVideo1,
  promoVideo2
}`;

function optimizeSanityImageUrl(url, { width = 1200, quality = 75 } = {}) {
  if (!url || !url.includes("cdn.sanity.io")) return url;
  const separator = url.includes("?") ? "&" : "?";
  return `${url}${separator}w=${width}&fit=max&auto=format&q=${quality}`;
}

function extractYouTubeId(url) {
  if (!url) return null;
  const match = url.match(
    /(?:youtu\.be\/|youtube\.com\/(?:embed\/|v\/|shorts\/|watch\?v=))([A-Za-z0-9_-]{11})/
  );
  return match ? match[1] : null;
}

function initYouTubeFacade(containerId, videoData, fallbackId) {
  const container = document.getElementById(containerId);
  if (!container || !videoData?.embedUrl) return;

  const embedUrl = videoData.embedUrl;
  const videoId = extractYouTubeId(embedUrl);
  const title = videoData.title || "YouTube video player";

  // No recognized YouTube ID (e.g. Vimeo or custom URL): fall back to normal iframe
  if (!videoId) {
    container.innerHTML = "";
    container.appendChild(createYouTubeIframe(embedUrl, title, fallbackId));
    return;
  }

  const img = document.createElement("img");
  img.src = `https://i.ytimg.com/vi/${videoId}/hqdefault.jpg`;
  img.alt = title;
  img.loading = "lazy";
  img.decoding = "async";

  // Optional: upgrade to maxresdefault if it exists, otherwise keep hqdefault
  const hiRes = new Image();
  hiRes.onload = () => {
    if (hiRes.naturalWidth > 120) img.src = hiRes.src;
  };
  hiRes.src = `https://i.ytimg.com/vi/${videoId}/maxresdefault.jpg`;

  container.setAttribute("aria-label", `Play: ${title}`);
  container.replaceChildren(img);

  const mount = () => {
    if (container.classList.contains("is-loaded")) return;
    container.classList.add("is-loaded");

    const separator = embedUrl.includes("?") ? "&" : "?";
    const autoplayUrl = `${embedUrl}${separator}autoplay=1`;
    container.replaceChildren(createYouTubeIframe(autoplayUrl, title, fallbackId));
  };

  container.addEventListener("click", mount, { once: true });
  container.addEventListener("keydown", (e) => {
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      mount();
    }
  });
}

function createYouTubeIframe(src, title, id) {
  const iframe = document.createElement("iframe");
  iframe.id = id;
  iframe.className = "iframe";
  iframe.src = src;
  iframe.title = title;
  iframe.frameBorder = "0";
  iframe.allow =
    "accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share";
  iframe.referrerPolicy = "strict-origin-when-cross-origin";
  iframe.allowFullscreen = true;
  iframe.style.cssText = "width:100%;height:100%;border:0;";
  return iframe;
}

async function loadHomePage() {
  try {
    const data = await client.fetch(query);

    if (!data) return;

    // 1. Hero Section Data
    if (data.heroTitle) document.getElementById("hero-title").innerText = data.heroTitle;
    if (data.heroSubtitle) document.getElementById("hero-subtitle").innerText = data.heroSubtitle;

    // Reveal the hero text and button smoothly together
    const heroContent = document.getElementById("hero-content");
    if (heroContent) {
      heroContent.classList.add("content-visible");
    }

    const aboutBtn = document.getElementById("aboutBTN");
    if (aboutBtn) {
      aboutBtn.classList.add("content-visible");
    }

    // 2. About Section
    if (data.aboutTitle) document.getElementById("about-title").innerText = data.aboutTitle;
    if (data.aboutText) document.getElementById("about-text").innerText = data.aboutText;

    // 3. Carousel Section
    if (data.galleryImages && data.galleryImages.length > 0) {
      const carouselContainer = document.getElementById("carousel-inner");
      carouselContainer.innerHTML = "";

      const isMobile = window.matchMedia("(max-width: 768px)").matches;
      const targetWidth = isMobile ? 800 : 1400;

      data.galleryImages.forEach((imageUrl, index) => {
        const itemDiv = document.createElement("div");
        itemDiv.className = `carousel-item ${index === 0 ? "active" : ""}`;

        const img = document.createElement("img");
        img.className = "d-block carouselIMG";
        img.src = optimizeSanityImageUrl(imageUrl, { width: targetWidth, quality: 75 });
        img.alt = `Slika ${index + 1}`;

        if (index === 0) {
          img.fetchPriority = "high";
          img.decoding = "sync";
        } else {
          img.loading = "lazy";
          img.decoding = "async";
        }

        itemDiv.appendChild(img);
        carouselContainer.appendChild(itemDiv);
      });
    }

    // 4. Promo Video 1
    if (data.promoVideo1) {
      if (data.promoVideo1.title) document.getElementById("promo1-title").innerText = data.promoVideo1.title;
      if (data.promoVideo1.subtitle) document.getElementById("promo1-subtitle").innerText = `"${data.promoVideo1.subtitle}"`;
      if (data.promoVideo1.description) document.getElementById("promo1-desc").innerText = data.promoVideo1.description;
      initYouTubeFacade("promo1-facade", data.promoVideo1, "promo1-iframe");
    }

    // 5. Promo Video 2
    if (data.promoVideo2) {
      if (data.promoVideo2.title) document.getElementById("promo2-title").innerText = data.promoVideo2.title;
      if (data.promoVideo2.subtitle) document.getElementById("promo2-subtitle").innerText = `"${data.promoVideo2.subtitle}"`;
      initYouTubeFacade("promo2-facade", data.promoVideo2, "promo2-iframe");
    }
  } catch (error) {
    console.error("Greška pri dohvaćanju podataka iz Sanityja:", error);
  }
}

document.addEventListener("DOMContentLoaded", loadHomePage);