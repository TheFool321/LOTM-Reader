

<script lang="ts">
  import { onMount, onDestroy } from "svelte";
  type Volume = {
  number: number;
  roman: string;
  title: string;
  spanish: string;
  start: number;
  end: number;
};

  let readerElement: HTMLDivElement;
  let selectedFile = "";
  let selectedVolume: Volume | null = null;
  let status = "Selecciona tus manuscritos para comenzar.";
  let loading = false;
  let book: any = null;
  let rendition: any = null;
  let selectedImage = "";
  let imageZoom = 1;
  let savedBooks: string[] = [];
  let analyzing = false;
let indexResults: {
  file: string;
  chapters: number;
  first: number | null;
  last: number | null;
}[] = [];

let chapterEntries: {
  fileName: string;
  number: number;
  title: string;
  href: string;
}[] = [];


const volumes: Volume[] = [
  { number: 1, roman: "I", title: "Clown", spanish: "Payaso", start: 1, end: 213 },
  { number: 2, roman: "II", title: "Faceless", spanish: "Sin Rostro", start: 214, end: 482 },
  { number: 3, roman: "III", title: "Traveler", spanish: "Viajero", start: 483, end: 732 },
  { number: 4, roman: "IV", title: "Undying", spanish: "Eterno", start: 733, end: 946 },
  { number: 5, roman: "V", title: "Red Priest", spanish: "Sacerdote Rojo", start: 947, end: 1150 },
  { number: 6, roman: "VI", title: "Lightseeker", spanish: "Buscador de Luz", start: 1151, end: 1266 },
  { number: 7, roman: "VII", title: "Hanged Man", spanish: "El Ahorcado", start: 1267, end: 1353 },
  { number: 8, roman: "VIII", title: "The Fool", spanish: "El Loco", start: 1354, end: 1430 }
];

  function openDatabase(): Promise<IDBDatabase> {
    return new Promise((resolve, reject) => {
      const request = indexedDB.open("TheFoolsGrimoire", 1);

      request.onupgradeneeded = () => {
        const db = request.result;
        if (!db.objectStoreNames.contains("books")) {
          db.createObjectStore("books", { keyPath: "name" });
        }
      };

      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });
  }

  async function refreshSavedBooks() {
    const db = await openDatabase();

    savedBooks = await new Promise<string[]>((resolve, reject) => {
      const transaction = db.transaction("books", "readonly");
      const request = transaction.objectStore("books").getAllKeys();

      request.onsuccess = () => resolve(request.result as string[]);
      request.onerror = () => reject(request.error);
    });

    db.close();
  }

  async function saveBooks(files: File[]) {
    const records = [];

    for (const file of files) {
      if (!file.name.toLowerCase().endsWith(".epub")) continue;

      records.push({
        name: file.name,
        data: await file.arrayBuffer(),
        updatedAt: Date.now()
      });
    }

    if (records.length === 0) {
      throw new Error("No se encontraron archivos EPUB válidos.");
    }

    const db = await openDatabase();

    await new Promise<void>((resolve, reject) => {
      const transaction = db.transaction("books", "readwrite");
      const store = transaction.objectStore("books");

      for (const record of records) {
        store.put(record);
      }

      transaction.oncomplete = () => resolve();
      transaction.onerror = () => reject(transaction.error);
      transaction.onabort = () => reject(transaction.error);
    });

    db.close();
    await refreshSavedBooks();

    return records.length;
  }

  async function getSavedBook(name: string): Promise<File> {
    const db = await openDatabase();

    const record = await new Promise<any>((resolve, reject) => {
      const transaction = db.transaction("books", "readonly");
      const request = transaction.objectStore("books").get(name);

      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });

    db.close();

    if (!record) {
      throw new Error("No se encontró el manuscrito guardado.");
    }

    return new File([record.data], record.name, {
      type: "application/epub+zip"
    });
  }

  onMount(() => {
    refreshSavedBooks().catch((error) => {
      console.error(error);
      status = "No se pudo acceder al almacenamiento local.";
    });

    const zipScript = document.createElement("script");
    zipScript.src = "https://cdnjs.cloudflare.com/ajax/libs/jszip/3.10.1/jszip.min.js";

    zipScript.onload = () => {
      const epubScript = document.createElement("script");
      epubScript.src = "https://unpkg.com/epubjs@0.3.93/dist/epub.min.js";

      epubScript.onload = () => {
        status = "Lector preparado. Tu biblioteca local está disponible.";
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

  async function loadBookFile(file: File) {
    if (!file.name.toLowerCase().endsWith(".epub")) {
      throw new Error("Selecciona un archivo EPUB válido.");
    }

    if (!(window as any).ePub) {
      throw new Error("El lector todavía está cargando. Inténtalo de nuevo.");
    }

    loading = true;
    selectedFile = file.name;
    status = "Abriendo tu manuscrito...";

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
      status = "Manuscrito abierto correctamente.";
    } finally {
      loading = false;
    }
  }

  async function openBook(event: Event) {
    const input = event.currentTarget as HTMLInputElement;
    const files = Array.from(input.files ?? []);

    if (files.length === 0) return;

    loading = true;
    status = "Guardando tus manuscritos en este dispositivo...";

    try {
      const count = await saveBooks(files);
      status = `${count} manuscrito(s) guardado(s) en tu biblioteca.`;

      await loadBookFile(files[0]);
    } catch (error) {
      console.error(error);
      status = "Error: " + (error instanceof Error ? error.message : String(error));
    } finally {
      loading = false;
      input.value = "";
    }
  }

  async function openSavedBook(name: string) {
    try {
      const file = await getSavedBook(name);
      await loadBookFile(file);
    } catch (error) {
      console.error(error);
      status = "Error: " + (error instanceof Error ? error.message : String(error));
    }
  }
    async function openChapterEntry(entry: typeof chapterEntries[number]) {
    try {
      const file = await getSavedBook(entry.fileName);
      await loadBookFile(file);

      if (rendition && entry.href) {
        await rendition.display(entry.href);
        status = `Capítulo ${entry.number} abierto correctamente.`;
      }
    } catch (error) {
      console.error(error);
      status = "No se pudo abrir el capítulo.";
    }
  }
  async function analyzeLibrary() {
    if (!(window as any).ePub) {
      status = "El lector todavía está cargando.";
      return;
    }

    if (savedBooks.length === 0) {
      status = "No hay manuscritos guardados.";
      return;
    }

    analyzing = true;
    indexResults = [];
    chapterEntries = [];
    status = "Analizando los índices de tus manuscritos...";

    try {
      for (const name of savedBooks) {
        let parsedBook: any = null;

        try {
          const file = await getSavedBook(name);
          parsedBook = (window as any).ePub(await file.arrayBuffer());

          await parsedBook.ready;

          const navigation = await parsedBook.loaded.navigation;
          const toc = navigation?.toc ?? [];

          function flatten(items: any[]): any[] {
            return items.flatMap((item) => [
              item,
              ...flatten(item.subitems ?? [])
            ]);
          }

          const entries = flatten(toc);
const foundChapters = new Map<number, any>();

// Primero recogemos los capítulos del índice EPUB.
for (const item of entries) {
  const title = String(item.label ?? "")
    .replace(/[\u200B-\u200D\uFEFF]/g, "")
    .trim();

  const match = title.match(
    /^(?:Cap[ií]tulo\s+(\d+)|(\d+)(?=\s|[:.]))/i
  );

  if (match) {
    const number = Number(match[1] ?? match[2]);

    foundChapters.set(number, {
      fileName: name,
      number,
      title,
      href: String(item.href ?? "")
    });
  }
}

// Después revisamos las páginas internas del EPUB.
const JSZip = (window as any).JSZip;
const zip = await JSZip.loadAsync(await file.arrayBuffer());
const opfText = await zip.file("content.opf").async("string");
const opf = new DOMParser().parseFromString(opfText, "application/xml");

const documents = Array.from(
  opf.querySelectorAll("manifest item")
).filter((item: any) =>
  item.getAttribute("media-type") === "application/xhtml+xml"
);

for (const documentItem of documents) {
  const href = documentItem.getAttribute("href") ?? "";
  const zipFile = zip.file(href);

  if (!zipFile) continue;

  const pageText = await zipFile.async("string");
  const page = new DOMParser().parseFromString(pageText, "text/html");

  const headings = Array.from(
    page.querySelectorAll("p, h1, h2, h3")
  );

  for (const heading of headings) {
    const title = String(heading.textContent ?? "")
      .replace(/[\u200B-\u200D\uFEFF]/g, "")
      .replace(/\s+/g, " ")
      .trim();

    const match = title.match(
      /^(?:Cap[ií]tulo\s+(\d+)|(\d+)\s+Cap[ií]tulo)/i
    );

    if (!match) continue;

    const number = Number(match[1] ?? match[2]);

    if (!foundChapters.has(number)) {
      foundChapters.set(number, {
        fileName: name,
        number,
        title,
        href
      });
    }

    break;
  }
}

const fileChapters = Array.from(foundChapters.values())
  .sort((a, b) => a.number - b.number);

chapterEntries.push(...fileChapters);

          
          indexResults.push({
            file: name,
            chapters: fileChapters.length,
            first: fileChapters[0]?.number ?? null,
            last: fileChapters[fileChapters.length - 1]?.number ?? null
          });

        } finally {
          if (parsedBook) parsedBook.destroy();
        }
      }

      status = `Análisis terminado: ${chapterEntries.length} capítulos encontrados en ${indexResults.length} manuscritos.`;
    } catch (error) {
      console.error(error);
      status = "No se pudo completar el análisis: " +
        (error instanceof Error ? error.message : String(error));
    } finally {
      analyzing = false;
    }
  }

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



<section class="mb-6 rounded-xl border border-[#987447]/60 bg-[#211923] p-4">
  <p class="mb-3 font-serif text-lg text-[#e7c994]">
    Archivo de la Niebla Gris
  </p>

  <button
    class="w-full rounded-md border border-[#987447] bg-[#72552e]/30 px-4 py-3 font-serif text-sm text-[#ead8b5] transition hover:bg-[#987447]/40 disabled:opacity-50"
    onclick={analyzeLibrary}
    disabled={analyzing || savedBooks.length === 0}
  >
    {analyzing ? "Analizando manuscritos..." : "◈ Analizar manuscritos"}
  </button>
   <p class="mt-3 text-sm leading-6 text-[#e7c994]">
  {status}
</p>
  {#if indexResults.length > 0}
    <div class="mt-4 space-y-3">
      <p class="text-xs uppercase tracking-wider text-[#c5a36a]">
        Resultado del análisis
      </p>

      {#each indexResults as result}
        <div class="rounded-md border border-[#987447]/30 bg-[#171419] p-3">
          <p class="break-words text-sm text-[#ead8b5]">{result.file}</p>
          <p class="mt-1 text-xs text-[#bda47d]">
            {result.chapters} capítulos encontrados
            {#if result.first !== null}
              · Del {result.first} al {result.last}
            {/if}
          </p>
        </div>
      {/each}

      <p class="text-sm text-[#d6b273]">
        Total: {chapterEntries.length} capítulos identificados.
      </p>
    </div>
  {/if}
</section>

{#if savedBooks.length > 0}
  <section class="mb-6 rounded-xl border border-[#987447]/60 bg-[#211923] p-4">
    <p class="mb-3 text-xs uppercase tracking-[0.25em] text-[#c5a36a]">
      Manuscritos conservados en este dispositivo
    </p>

    <div class="space-y-2">
      {#each savedBooks as savedName}
        <button
          class="block w-full rounded-md border border-[#987447]/40 bg-[#171419] px-3 py-3 text-left font-serif text-sm text-[#ead8b5] transition hover:bg-[#72552e]/20"
          onclick={() => openSavedBook(savedName)}
        >
          ◈ {savedName}
        </button>
      {/each}
    </div>
  </section>
{/if}
<section class="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
{#each volumes as volume}
<button
  type="button"
  onclick={() => selectedVolume = volume}
  class="group relative w-full overflow-hidden rounded-xl border border-[#987447]/70 bg-[#211923] p-5 text-center shadow-xl transition duration-300 hover:-translate-y-1 hover:border-[#d6b273]"
>
      <div class="absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-[#e0bd7b] to-transparent"></div>

    <div class="flex min-h-48 flex-col items-center justify-center rounded-sm border border-[#987447]/50 bg-[radial-gradient(ellipse_at_center,_#49334b,_#17121b_75%)] p-5 text-center">
      <span class="text-sm tracking-[0.4em] text-[#d6b273]">◈ ✧ ◈</span>
      <span class="mt-4 text-xs uppercase tracking-[0.35em] text-[#b58d50]">
        Volumen {volume.roman}
      </span>
      <h3 class="mt-3 font-serif text-2xl text-[#f0d6a0]">
        {volume.title}
      </h3>
      <div class="my-3 h-px w-16 bg-[#987447]"></div>
      <p class="font-serif text-sm italic text-[#c1ae91]">
        {volume.spanish}
      </p>
      <span class="mt-4 text-xl text-[#d6b273]">❧</span>
    </div>
  </button>
{/each}
  {#if selectedFile}
    <article class="group relative overflow-hidden rounded-xl border border-[#987447]/70 bg-[#211923] p-4 shadow-xl transition duration-300 hover:-translate-y-1 hover:shadow-[0_12px_30px_rgba(180,139,65,0.16)]">

      <div class="absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-[#e0bd7b] to-transparent"></div>

      <div class="flex gap-4">
        <div class="relative flex h-48 w-28 shrink-0 items-center justify-center overflow-hidden rounded-sm border border-[#c5a36a]/60 bg-[linear-gradient(90deg,#211523,#49334b_18%,#302039_75%,#17121b)] shadow-[5px_5px_12px_rgba(0,0,0,0.55)]">
          <div class="absolute left-1 top-0 h-full w-2 border-r border-[#c5a36a]/40 bg-black/20"></div>
          <div class="absolute inset-2 border border-[#c5a36a]/50"></div>
          <div class="absolute inset-4 border border-[#c5a36a]/30"></div>

          <div class="relative flex flex-col items-center text-center">
            <span class="text-2xl text-[#e0bd7b]">◈</span>
            <span class="my-4 text-3xl text-[#d2aa68]">♧</span>
            <span class="text-2xl text-[#e0bd7b]">◈</span>
          </div>
        </div>

        <div class="flex min-w-0 flex-1 flex-col justify-center">
          <p class="text-[9px] uppercase tracking-[0.25em] text-[#b58d50]">
            Manuscrito abierto
          </p>

          <h3 class="mt-3 break-words font-serif text-base leading-6 text-[#f0d6a0]">
            {selectedFile}
          </h3>

          <div class="my-3 h-px w-12 bg-[#987447]"></div>

          <p class="text-xs leading-5 text-[#b2a18a]">
            {status}
          </p>
        </div>
      </div>

      <div class="mt-4 border-t border-[#987447]/40 pt-3 text-center">
        <p class="text-[9px] uppercase tracking-[0.3em] text-[#a88953]">
          The Fool's Grimoire
        </p>
      </div>
    </article>
  {/if}

  <article class="group relative overflow-hidden rounded-xl border border-dashed border-[#987447]/70 bg-[#1b171d] p-4 transition duration-300 hover:-translate-y-1 hover:border-[#d1ad70] hover:bg-[#251c29]">

    <div class="flex gap-4">
      <div class="relative flex h-48 w-28 shrink-0 items-center justify-center overflow-hidden rounded-sm border border-[#987447]/60 bg-[linear-gradient(90deg,#211523,#3a2a3e_18%,#28202d_75%,#17121b)] shadow-[5px_5px_12px_rgba(0,0,0,0.5)]">
        <div class="absolute left-1 top-0 h-full w-2 border-r border-[#c5a36a]/40 bg-black/20"></div>
        <div class="absolute inset-2 border border-dashed border-[#c5a36a]/50"></div>

        <div class="relative flex flex-col items-center text-center">
          <span class="text-3xl text-[#d6b273]">✧</span>
          <span class="my-4 text-4xl text-[#c5a36a]">＋</span>
          <span class="text-3xl text-[#d6b273]">✧</span>
        </div>
      </div>

      <div class="flex min-w-0 flex-1 flex-col justify-center">
        <p class="text-[9px] uppercase tracking-[0.25em] text-[#a88953]">
          Nuevo registro
        </p>

        <h3 class="mt-3 font-serif text-xl leading-6 text-[#e7c994]">
          Añadir un tomo
        </h3>

        <p class="mt-3 text-xs leading-5 text-[#b2a18a]">
          Incorpora un nuevo manuscrito EPUB a tu colección.
        </p>
      </div>
    </div>

    <label class="mt-4 flex w-full cursor-pointer items-center justify-center gap-2 rounded-md border border-[#987447] bg-[#72552e]/20 px-3 py-3 font-serif text-sm text-[#ead8b5] transition hover:bg-[#987447]/30">
      <span class="text-lg">＋</span>
      Incorporar manuscrito
      <input
        type="file"
        accept=".epub,application/epub+zip"
        multiple
        class="hidden"
        onchange={openBook}
      />
    </label>

    <div class="mt-4 border-t border-[#987447]/40 pt-3 text-center">
      <p class="text-[9px] uppercase tracking-[0.3em] text-[#a88953]">
        Archivo de la Niebla Gris
      </p>
    </div>
  </article>

</section>
{#if selectedVolume}
  <section class="mt-8 rounded-xl border border-[#987447]/70 bg-[#171419] p-5 shadow-xl">
    <div class="mb-5 flex items-center justify-between gap-3">
      <div>
        <p class="text-xs uppercase tracking-[0.3em] text-[#b58d50]">
          Archivo del volumen {selectedVolume.roman}
        </p>
        <h2 class="mt-2 font-serif text-2xl text-[#f0d6a0]">
          {selectedVolume.title}
        </h2>
        <p class="mt-1 font-serif text-sm italic text-[#c1ae91]">
          {selectedVolume.spanish}
        </p>
      </div>

      <button
        type="button"
        onclick={() => selectedVolume = null}
        class="rounded-md border border-[#987447]/70 px-3 py-2 text-sm text-[#e7c994] hover:bg-[#987447]/20"
      >
        Cerrar
      </button>
    </div>

    <div class="mb-4 h-px bg-[#987447]/50"></div>

    {#if chapterEntries.length > 0}
      <p class="mb-4 text-sm text-[#b2a18a]">
        Capítulos {selectedVolume.start}–{selectedVolume.end}
      </p>

      <div class="space-y-2">
        {#each chapterEntries.filter(entry => entry.number >= selectedVolume!.start && entry.number <= selectedVolume!.end) as entry (entry.number)}
          <button
            type="button"
            onclick={() => openChapterEntry(entry)}
            class="w-full rounded-lg border border-[#987447]/40 bg-[#211923] px-4 py-3 text-left transition hover:border-[#d6b273] hover:bg-[#302337]"
          >
            <span class="text-xs text-[#b58d50]">
              Capítulo {entry.number}
            </span>
            <span class="mt-1 block font-serif text-[#ead8b5]">
              {entry.title}
            </span>
          </button>
        {/each}
      </div>
    {:else}
      <p class="text-sm leading-6 text-[#c1ae91]">
        Todavía no hay capítulos en el índice. Primero tendrás que analizar los manuscritos EPUB.
      </p>
    {/if}
  </section>
{/if}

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

