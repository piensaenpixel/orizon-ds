import { oporDefineMessages } from '@opor/primitives/i18n';

declare module '@opor/primitives/i18n' {
  interface OporMessages {
    benchmark: {
      /** Your value is missing or not measured yet. */
      noDataYet: string;
      /** The peers' average is missing. */
      noPeerData: string;
      /** Within the tolerance of the peers' average. */
      inLine: string;
      /** A small count equal to the peers'. */
      same: string;
      /** A relative gap: `{n}` is the rounded percentage. */
      pctBetter: string;
      pctWorse: string;
      /** A gap in percentage points (`unit: 'pct'`), singular and plural: `{count}` is the rounded gap. */
      ptBetterOne: string;
      ptBetterOther: string;
      ptWorseOne: string;
      ptWorseOther: string;
      /** A gap in a small count (`isAbsolute`): `{n}` is the difference. */
      moreBetter: string;
      moreWorse: string;
      fewerBetter: string;
      fewerWorse: string;
      /** Your value in PeerCompare's spoken text: `{value}`. */
      you: string;
      /** Who the peers are in PeerCompare's spoken text, a sentence of its own: `{group}`. */
      among: string;
      /** The tooltip on PeerCompare's line: `{group}`. */
      peersTip: string;
      /** PeerNote: `{label}` (Peers avg) and `{group}`. */
      peerNote: string;
    };
  }
}

/** The benchmark group in `OporI18n.messages()`. Imported by `oporPeerDelta` and PeerCompare, so it is never tree-shaken. */
export const OPOR_BENCHMARK_MESSAGES = oporDefineMessages('benchmark', {
  en: {
    noDataYet: 'No data to compare yet',
    noPeerData: 'No peer data',
    inLine: 'In line with peers',
    same: 'Same as peers',
    pctBetter: '{n}% better than peers',
    pctWorse: '{n}% worse than peers · room to improve',
    ptBetterOne: '{count} pt better than peers',
    ptBetterOther: '{count} pts better than peers',
    ptWorseOne: '{count} pt worse than peers · room to improve',
    ptWorseOther: '{count} pts worse than peers · room to improve',
    moreBetter: '{n} more than peers · better than average',
    moreWorse: '{n} more than peers · room to improve',
    fewerBetter: '{n} fewer than peers · better than average',
    fewerWorse: '{n} fewer than peers · room to improve',
    you: 'You {value}',
    among: 'Among {group}',
    peersTip: 'Peers: {group}',
    peerNote: '{label}: compared with {group}',
  },
  es: {
    noDataYet: 'Aún no hay datos para comparar',
    noPeerData: 'Sin datos del grupo',
    inLine: 'En línea con el grupo',
    same: 'Igual que el grupo',
    pctBetter: '{n} % mejor que el grupo',
    pctWorse: '{n} % peor que el grupo · margen de mejora',
    ptBetterOne: '{count} punto mejor que el grupo',
    ptBetterOther: '{count} puntos mejor que el grupo',
    ptWorseOne: '{count} punto peor que el grupo · margen de mejora',
    ptWorseOther: '{count} puntos peor que el grupo · margen de mejora',
    moreBetter: '{n} más que el grupo · mejor que la media',
    moreWorse: '{n} más que el grupo · margen de mejora',
    fewerBetter: '{n} menos que el grupo · mejor que la media',
    fewerWorse: '{n} menos que el grupo · margen de mejora',
    you: 'Tú {value}',
    among: 'Entre {group}',
    peersTip: 'Grupo: {group}',
    peerNote: '{label}: comparado con {group}',
  },
});
