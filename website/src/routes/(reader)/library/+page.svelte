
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
  imageZoom = Math.max(imageZoom - 0.25, 0.25);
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


<div class="min-h-screen bg-[#11100f] px-4 py-8 text-[#e5dccb] md:px-8">
  <div class="mx-auto max-w-5xl">

    <header class="relative mb-10 overflow-hidden rounded-2xl border border-[#80643d]/60 bg-[radial-gradient(ellipse_at_top,_#30243a,_#171411_70%)] px-5 py-10 text-center shadow-[0_0_35px_rgba(0,0,0,0.4)]">
      <div class="absolute left-0 top-0 h-px w-full bg-gradient-to-r from-transparent via-[#c5a36a] to-transparent"></div>

      <p class="text-xs uppercase tracking-[0.4em] text-[#c5a36a]">
        The Fool's Grimoire
      </p>

      <div class="my-4 text-3xl text-[#c5a36a]">◈ ✧ ◈</div>

      <h1 class="font-serif text-4xl font-semibold text-[#e4c995] md:text-5xl">
        Biblioteca
      </h1>

      <p class="mt-4 font-serif text-sm italic tracking-wider text-[#b8a98e] md:text-base">
        Los registros de la Niebla Gris
      </p>

      <div class="mx-auto mt-6 h-px w-32 bg-[#80643d]"></div>
      <p class="mt-4 text-xs tracking-[0.2em] text-[#98866b]">
        ARCHIVO PERSONAL DE MISTERIOS
      </p>
    </header>

    <section class="relative mb-8 overflow-hidden rounded-xl border border-[#80643d]/70 bg-[#1c1a18] p-5 shadow-lg md:p-7">
      <div class="absolute left-0 top-0 h-full w-1 bg-[#a88953]"></div>

      <div class="flex items-center gap-3">
        <span class="text-3xl text-[#c5a36a]">♧</span>
        <div>
          <h2 class="font-serif text-xl text-[#e4c995] md:text-2xl">
            Incorporar un nuevo volumen
          </h2>
          <p class="mt-1 text-sm text-[#a99b83]">
            Añade un manuscrito a tu archivo personal
          </p>
        </div>
      </div>

      <label class="mt-6 flex min-h-16 w-full cursor-pointer items-center justify-center gap-3 rounded-lg border border-[#a88953] bg-[#6f542b]/20 px-4 py-4 font-serif text-base tracking-wide text-[#ead8b2] transition hover:bg-[#8d6b36]/30 hover:shadow-[0_0_18px_rgba(180,139,65,0.15)]">
        <span class="text-2xl">＋</span>
        Seleccionar archivo EPUB
        <input
          type="file"
          accept=".epub,application/epub+zip"
          class="hidden"
          onchange={openBook}
        />
      </label>

      <p class="mt-4 text-center text-sm text-[#b9aa91]">
        {status}
      </p>

      {#if selectedFile}
        <div class="mt-3 rounded-lg border border-[#80643d]/40 bg-black/20 px-4 py-3">
          <p class="text-xs uppercase tracking-widest text-[#a88953]">
            Manuscrito seleccionado
          </p>
          <p class="mt-1 break-all text-sm text-[#e5dccb]">
            {selectedFile}
          </p>
        </div>
      {/if}
    </section>

    {#if loading}
      <div class="mb-5 rounded-lg border border-[#80643d]/40 bg-[#211d19] p-4 text-center font-serif text-[#d5bd8d]">
        Preparando las páginas del manuscrito...
      </div>
    {/if}

    <section class="overflow-hidden rounded-xl border border-[#80643d]/70 bg-[#191817] shadow-[0_10px_35px_rgba(0,0,0,0.35)]">

      <div class="flex items-center justify-between border-b border-[#80643d]/50 bg-[#24201d] px-3 py-4 md:px-5">
        <button
          class="rounded-md border border-[#80643d]/70 px-4 py-2 font-serif text-sm text-[#e4c995] transition hover:bg-[#80643d]/20"
          onclick={previousPage}
        >
          ← Anterior
        </button>

        <div class="text-center">
          <p class="text-[10px] uppercase tracking-[0.3em] text-[#a88953]">
            Manuscrito
          </p>
          <p class="mt-1 font-serif text-sm text-[#e5dccb]">
            Lectura
          </p>
        </div>


<div class="min-h-screen overflow-hidden bg-[#100e12] px-4 py-7 text-[#e8dcc5] md:px-8">
  <div class="mx-auto max-w-6xl">

    <header class="relative mb-8 overflow-hidden rounded-xl border border-[#967344]/60 bg-[radial-gradient(ellipse_at_top,_#34243e,_#171218_75%)] px-5 py-9 text-center shadow-2xl">
      <div class="absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-[#d7b574] to-transparent"></div>
      <div class="text-2xl tracking-[0.5em] text-[#d3ad70]">◈ ✧ ◈</div>

      <p class="mt-3 text-[10px] uppercase tracking-[0.4em] text-[#c5a36a]">
        The Fool's Grimoire
      </p>

      <h1 class="mt-3 font-serif text-4xl font-semibold text-[#f0d6a0] md:text-5xl">
        Biblioteca
      </h1>

      <p class="mt-3 font-serif text-sm italic tracking-wider text-[#c1ae91] md:text-base">
        Los registros de la Niebla Gris
      </p>

      <div class="mx-auto mt-6 h-px w-32 bg-[#967344]"></div>

      <p class="mt-4 text-[10px] uppercase tracking-[0.3em] text-[#a58b68]">
        Archivo personal de misterios
      </p>
    </header>

    <div class="mb-6 flex items-center justify-between gap-3">
      <div>
        <p class="text-[10px] uppercase tracking-[0.3em] text-[#a88953]">
          Colección privada
        </p>
        <h2 class="mt-1 font-serif text-2xl text-[#e7c994]">
          Mis manuscritos
        </h2>
      </div>
      <span class="text-3xl text-[#b58d50]">❧</span>
    </div>

    <section class="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">

      {#if selectedFile}
        <article class="group relative overflow-hidden rounded-lg border border-[#987447]/70 bg-[linear-gradient(145deg,#29202d,#171318_70%)] p-4 shadow-xl">
          <div class="absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-[#d6b273] to-transparent"></div>

          <div class="flex min-h-48 flex-col items-center justify-center rounded border border-[#987447]/40 bg-[radial-gradient(ellipse_at_center,_#49334b,_#211923_75%)] px-4 py-6 text-center">
            <div class="text-5xl text-[#e0bd7b]">♧</div>
            <div class="my-3 text-xl tracking-[0.35em] text-[#c49b5c]">◈ ✧ ◈</div>
            <p class="font-serif text-xl text-[#f0d6a0]">
              Manuscrito
            </p>
            <p class="mt-2 text-[10px] uppercase tracking-[0.25em] text-[#bda47d]">
              Archivo personal
            </p>
          </div>

          <div class="px-2 pt-4 text-center">
            <p class="text-[10px] uppercase tracking-[0.25em] text-[#a88953]">
              Archivo abierto
            </p>
            <h3 class="mt-2 break-words font-serif text-base text-[#ead8b5]">
              {selectedFile}
            </h3>
            <p class="mt-3 text-xs text-[#b2a18a]">
              {status}
            </p>
          </div>
        </article>
      {/if}

      <article class="flex min-h-[320px] flex-col items-center justify-center rounded-lg border border-dashed border-[#987447]/70 bg-[#1b171d] p-6 text-center transition hover:border-[#d1ad70] hover:bg-[#28202a]">
        <div class="mb-5 text-5xl text-[#c5a36a]">✧</div>
        <div class="mb-3 text-2xl text-[#b58d50]">＋</div>

        <h3 class="font-serif text-xl text-[#e7c994]">
          Incorporar un volumen
        </h3>

        <p class="mt-3 max-w-xs text-sm leading-6 text-[#b2a18a]">
          Añade un nuevo manuscrito EPUB a tu colección privada
        </p>

        <label class="mt-6 w-full cursor-pointer rounded-md border border-[#987447] bg-[#72552e]/20 px-4 py-3 font-serif text-sm text-[#ead8b5] transition hover:bg-[#987447]/30">
          Seleccionar archivo EPUB
          <input
            type="file"
            accept=".epub,application/epub+zip"
            class="hidden"
            onchange={openBook}
          />
        </label>
      </article>

    </section>

    {#if loading}
      <div class="mt-6 rounded-lg border border-[#987447]/50 bg-[#211b24] p-4 text-center font-serif text-[#e1c48f]">
        Preparando las páginas del manuscrito...
      </div>
    {/if}

    <section class="mt-10 overflow-hidden rounded-xl border border-[#987447]/70 bg-[#171419] shadow-[0_12px_40px_rgba(0,0,0,0.5)]">

      <div class="flex items-center justify-between border-b border-[#80643d]/50 bg-[#28212a] px-3 py-4 md:px-5">
        <button
          class="rounded-md border border-[#987447]/70 px-3 py-2 font-serif text-sm text-[#e7c994] transition hover:bg-[#987447]/20"
          onclick={previousPage}
        >
          ← Anterior
        </button>

        <div class="text-center">
          <p class="text-[10px] uppercase tracking-[0.3em] text-[#b58d50]">
            Sala de lectura
          </p>
          <p class="mt-1 font-serif text-sm text-[#ead8b5]">
            Manuscrito
          </p>
        </div>

        <button
          class="rounded-md border border-[#987447]/70 px-3 py-2 font-serif text-sm text-[#e7c994] transition hover:bg-[#987447]/20"
          onclick={nextPage}
        >
          Siguiente →
        </button>
      </div>

      <div
        bind:this={readerElement}
        class="min-h-[65vh] w-full bg-base-100"
      ></div>

      <div class="border-t border-[#80643d]/40 bg-[#211b24] px-4 py-3 text-center">
        <p class="text-xs tracking-wider text-[#bda47d]">
          ◈ FIN DEL MARCO DE LECTURA ◈
        </p>
      </div>
    </section>

    <footer class="py-8 text-center">
      <div class="mb-3 text-xl text-[#987447]">◈</div>
      <p class="text-xs tracking-wider text-[#a58b68]">
        Tus manuscritos se abren localmente en tu dispositivo.
      </p>
      <p class="mt-2 text-[10px] uppercase tracking-[0.3em] text-[#76634e]">
        Más allá de la Niebla Gris
      </p>
    </footer>

  </div>
</div>


{#if selectedImage}
  <div class="fixed inset-0 z-[9999] bg-black flex flex-col items-center justify-between">

    <div class="flex-1 w-full min-h-0 flex items-center justify-center overflow-auto p-2">
      <img
        src={selectedImage}
        alt="Ilustración del libro"
        style={`max-width:100%; max-height:100%; width:auto; height:auto; object-fit:contain; transform:scale(${imageZoom});`}
      />
    </div>

    <div class="w-full flex justify-center items-center gap-5 py-4 pb-6 bg-[#171717] shrink-0">
      <button
        onclick={zoomOut}
        aria-label="Reducir imagen"
        style="width:52px;height:52px;border-radius:50%;background:#292929;color:white;border:2px solid white;font-size:30px;"
      >
        −
      </button>

      <button
        onclick={zoomIn}
        aria-label="Ampliar imagen"
        style="width:52px;height:52px;border-radius:50%;background:#292929;color:white;border:2px solid white;font-size:30px;"
      >
        +
      </button>

      <button
        onclick={closeImage}
        aria-label="Cerrar imagen"
        style="width:52px;height:52px;border-radius:50%;background:#292929;color:white;border:2px solid white;font-size:25px;"
      >
        ✕
      </button>
    </div>
  </div>
{/if}

