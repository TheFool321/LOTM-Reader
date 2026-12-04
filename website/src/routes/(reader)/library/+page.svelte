
<script lang="ts">
  import { onMount, onDestroy } from "svelte";

  let readerElement: HTMLDivElement;
  let selectedFile = "";
  let status = "Selecciona un archivo EPUB para comenzar.";
  let loading = false;
  let book: any = null;
  let rendition: any = null;
  let selectedImage = "";
let imageZoom = 1;

function closeImage() {
  selectedImage = "";
  imageZoom = 1;
}
function zoomIn() {
  imageZoom = Math.min(imageZoom + 0.5, 4);
}

function zoomOut() {
  imageZoom = Math.max(imageZoom - 0.5, 1);
}
  onMount(() => {
  const zipScript = document.createElement("script");
  zipScript.src = "https://cdnjs.cloudflare.com/ajax/libs/jszip/3.10.1/jszip.min.js";

  zipScript.onload = () => {
    const epubScript = document.createElement("script");
    epubScript.src = "https://unpkg.com/epubjs@0.3.93/dist/epub.min.js";

    epubScript.onload = () => {
      status = "Lector preparado. Selecciona tu EPUB.";
    };

    epubScript.onerror = () => {
      status = "No se pudo cargar EPUB.js.";
    };

    document.head.appendChild(epubScript);
  };

  zipScript.onerror = () => {
    status = "No se pudo cargar JSZip.";
  };

  document.head.appendChild(zipScript);
});

  async function openBook(event: Event) {
    const input = event.currentTarget as HTMLInputElement;
    const file = input.files?.[0];

    if (!file) return;

    if (!file.name.toLowerCase().endsWith(".epub")) {
      status = "Selecciona un archivo EPUB válido.";
      return;
    }

    if (!(window as any).ePub) {
      status = "El lector todavía está cargando. Inténtalo de nuevo.";
      return;
    }

    loading = true;
    selectedFile = file.name;
    status = "Abriendo tu libro...";

    try {
      if (rendition) rendition.destroy();
      if (book) book.destroy();

      const contents = await file.arrayBuffer();
      book = (window as any).ePub(contents);

      await book.ready;

      rendition = book.renderTo(readerElement, {
  width: "100%",
  height: "100%",
  flow: "scrolled",
  spread: "none"
});
rendition.hooks.content.register((contents: any) => {
  const images = contents.document.querySelectorAll("img");

  images.forEach((img: HTMLImageElement) => {
    img.style.cursor = "zoom-in";

    img.addEventListener("click", () => {
      selectedImage = img.src;
      imageZoom = 1;
    });
  });
});
      await rendition.display();

      status = "Libro abierto correctamente.";
    } catch (error) {
      console.error(error);
      status = "Error: " + (error instanceof Error ? error.message : String(error));
    } finally {
      loading = false;
    }
  }

  function previousPage() {
    rendition?.prev();
  }

  function nextPage() {
    rendition?.next();
  }

  onDestroy(() => {
    if (rendition) rendition.destroy();
    if (book) book.destroy();
  });
</script>

<svelte:head>
  <title>Biblioteca — The Fool's Grimoire</title>
  <meta name="description" content="Tu biblioteca personal de Lord of the Mysteries." />
</svelte:head>

<div class="min-h-screen bg-base-100 text-base-content px-4 py-8">
  <div class="mx-auto max-w-4xl">
    <div class="text-center mb-8">
      <p class="text-sm tracking-[0.3em] uppercase opacity-60">
        The Fool's Grimoire
      </p>
      <h1 class="text-3xl font-serif mt-3">Biblioteca</h1>
      <p class="opacity-70 mt-3">
        Tu colección personal de conocimiento y misterio.
      </p>
    </div>

    <section class="rounded-xl border border-base-content/20 bg-base-200 p-5 mb-6">
      <h2 class="text-lg font-semibold mb-3">Abrir un volumen</h2>

      <label class="btn btn-primary w-full">
        Seleccionar archivo EPUB
        <input
          type="file"
          accept=".epub,application/epub+zip"
          class="hidden"
          onchange={openBook}
        />
      </label>

      <p class="text-sm opacity-70 mt-4">{status}</p>

      {#if selectedFile}
        <p class="text-sm mt-2 break-all">
          Archivo: {selectedFile}
        </p>
      {/if}
    </section>

    {#if loading}
      <p class="text-center py-8">Preparando las páginas...</p>
    {/if}

    <section class="rounded-xl border border-base-content/20 overflow-hidden bg-base-200">
      <div class="flex justify-between items-center p-3 border-b border-base-content/20">
        <button class="btn btn-sm btn-outline" onclick={previousPage}>
          Anterior
        </button>
        <span class="text-sm opacity-70">Lectura</span>
        <button class="btn btn-sm btn-outline" onclick={nextPage}>
          Siguiente
        </button>
      </div>

      <div
        bind:this={readerElement}
        class="w-full min-h-[65vh] bg-base-100"
      ></div>
    </section>

    <p class="text-xs opacity-50 text-center mt-5">
      Tus archivos se abren localmente desde tu dispositivo.
    </p>
  </div>

{#if selectedImage}
  <div class="fixed inset-0 z-[9999] bg-black flex flex-col items-center justify-center">
    <div class="fixed top-4 right-4 z-[10001] flex gap-3">
      <button
        onclick={zoomOut}
        aria-label="Reducir imagen"
        style="width:48px;height:48px;border-radius:50%;background:#222;color:white;border:2px solid white;font-size:28px;"
      >
        −
      </button>
      <button
        onclick={zoomIn}
        aria-label="Ampliar imagen"
        style="width:48px;height:48px;border-radius:50%;background:#222;color:white;border:2px solid white;font-size:28px;"
      >
        +
      </button>
      <button
        onclick={closeImage}
        aria-label="Cerrar imagen"
        style="width:48px;height:48px;border-radius:50%;background:#222;color:white;border:2px solid white;font-size:24px;"
      >
        ✕
      </button>
    </div>

    <div class="w-full h-full overflow-auto flex items-center justify-center">
      <img
        src={selectedImage}
        alt="Ilustración del libro"
        style={`width: ${imageZoom * 100}%; max-width: none; height: auto;`}
        class="object-contain"
      />
    </div>
  </div>
{/if}
</div>
