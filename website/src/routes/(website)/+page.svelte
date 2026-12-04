
<script>
  import { resolve } from "$app/paths";
  import imgTheFool from "$lib/assets/web-the-fool.jpg?enhanced&w=9999";
</script>

<svelte:head>
  <title>The Fool's Grimoire — Lord of the Mysteries</title>
  <meta
    name="description"
    content="The Fool's Grimoire: un espacio para explorar y leer Lord of the Mysteries."
  />
</svelte:head>

<main class="relative flex min-h-dvh flex-col items-center justify-center overflow-hidden bg-[#101010] px-5 py-12 text-[#e8dfcc] md:flex-row md:gap-16 md:px-12">

  <div class="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_center,_rgba(153,112,48,0.12),_transparent_70%)]"></div>

  <div class="relative z-10 flex justify-center">
    <figure class="overflow-hidden rounded-xl border border-[#8d713e]/50 shadow-[0_0_45px_rgba(0,0,0,0.8)]">
      <enhanced:img
        src={imgTheFool}
        alt="Ilustración de The Fool"
        class="h-[48dvh] max-h-[620px] w-auto object-contain md:h-[76dvh]"
      />
    </figure>
  </div>

  <section class="relative z-10 mt-10 flex w-full max-w-xl flex-col items-center text-center md:mt-0 md:items-start md:text-left">

    <p class="mb-3 text-xs uppercase tracking-[0.4em] text-[#b69a62]">
      Un grimorio para los misterios
    </p>

    <h1 class="font-serif text-4xl font-semibold tracking-wide text-[#d7bd85] drop-shadow-[0_0_15px_rgba(196,127,10,0.25)] md:text-6xl">
      The Fool's Grimoire
    </h1>

    <p class="mt-3 text-sm tracking-[0.25em] text-[#a99c83] md:text-base">
      LORD OF THE MYSTERIES
    </p>

    <div class="my-8 h-px w-24 bg-[#947642]"></div>

    <blockquote class="font-serif text-lg italic leading-relaxed text-[#e1d7c4] md:text-xl">
      <p>El Loco que no pertenece a esta era;</p>
      <p class="mt-3">el misterioso gobernante sobre la niebla gris;</p>
      <p class="mt-3">el Rey de Amarillo y Negro que empuña la buena fortuna.</p>
    </blockquote>

    <div class="my-8 h-px w-24 bg-[#947642]"></div>

    <a
      href={resolve("/library/")}
      class="rounded-md border border-[#a8894f] bg-[#6f542b]/20 px-8 py-4 font-serif text-base tracking-wider text-[#e8d4a9] shadow-lg transition duration-300 hover:bg-[#8d6b36]/40 hover:shadow-[0_0_20px_rgba(180,139,65,0.2)]"
    >
      Entrar a la Biblioteca
    </a>

    <p class="mt-6 text-xs tracking-widest text-[#817660]">
      MÁS ALLÁ DE LA NIEBLA GRIS
    </p>

  </section>
</main>
