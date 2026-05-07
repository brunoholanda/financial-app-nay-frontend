/** Frases motivacionais e de fé — exibidas no máximo uma vez por dia (horário local). */

export const MOTIVATION_PHRASES: string[] = [
  'Confia no Senhor de todo o teu coração e não te estribes no teu próprio entendimento. — Provérbios 3:5',
  'O justo nunca será abalado; será lembrado para sempre. — Salmos 112:6',
  'Porque para Deus nada é impossível. — Lucas 1:37',
  'Tudo posso naquele que me fortalece. — Filipenses 4:13',
  'Lança sobre ele toda a tua ansiedade, porque ele tem cuidado de ti. — 1 Pedro 5:7',
  'O Senhor é o meu pastor; nada me faltará. — Salmos 23:1',
  'Não temas, porque eu sou contigo; não te assombres, porque eu sou teu Deus. — Isaías 41:10',
  'Deem graças em todas as circunstâncias, pois esta é a vontade de Deus. — 1 Tessalonicenses 5:18',
  'Mais vale um punhado com tranqüilidade do que os dois punhos cheios com trabalho e caça ao vento. — Eclesiastes 4:6',
  'O amor é paciente, o amor é bondoso. — 1 Coríntios 13:4',
  'Bem-aventurados os misericordiosos, porque alcançarão misericórdia. — Mateus 5:7',
  'O que é impossível aos homens é possível a Deus. — Lucas 18:27',
  'Hoje é um bom dia para cuidar do que importa: paz, família e propósito.',
  'Pequenos passos constantes valem mais do que grandes planos que nunca começam.',
  'Organizar o dinheiro é cuidar de quem você ama e do seu futuro.',
  'Gratidão transforma o que temos em suficiente.',
  'Disciplina hoje é liberdade amanhã.',
  'Não compare o seu capítulo 1 com o capítulo 20 de outra pessoa.',
  'Faça o teu melhor na condição que tens, enquanto não tens condições melhores para fazeres melhor ainda. — Mario Sergio Cortella',
  'A paciência amadurece a alma e acalma o coração.',
  'Quem planta com constância colhe com alegria.',
  'Respira fundo. Você não precisa resolver tudo agora — só dar o próximo passo certo.',
  'Integridade é fazer a coisa certa mesmo quando ninguém está olhando.',
  'Cada centavo bem direcionado é um voto no tipo de vida que você quer construir.',
  'Amanhã agradece o esforço de hoje.',
  'Paz começa quando terminam as comparações e começam os agradecimentos.',
  'Seja gentil consigo mesmo: o progresso também é estar de pé depois de um dia difícil.',
  'Sabedoria é saber esperar no tempo certo e agir com coragem quando chegar.',
  'O trabalho honesto honra Deus e abençoa quem está ao seu redor.',
  'Tua história vale mais que qualquer relatório financeiro — os números são ferramentas, não definições.',
  'Que a tua fé seja maior que o teu medo.',
  'Celebre as vitórias pequenas: elas são a prova de que você está vivendo.',
  'Sê forte e corajoso — o Senhor, teu Deus, é contigo onde quer que andes. — Josué 1:9',
  'Buscai primeiro o reino de Deus, e todas estas coisas vos serão acrescentadas. — Mateus 6:33',
];

export function hashStringToPositiveInt(input: string): number {
  let h = 0;
  for (let i = 0; i < input.length; i += 1) {
    h = (h * 31 + input.charCodeAt(i)) >>> 0;
  }
  return h;
}

/** Mesma frase para todos no mesmo dia civil (fusos: data local da máquina). */
export function pickPhraseForLocalDate(yyyyMmDd: string): string {
  const list = MOTIVATION_PHRASES;
  if (list.length === 0) return '';
  const i = hashStringToPositiveInt(yyyyMmDd) % list.length;
  return list[i];
}
