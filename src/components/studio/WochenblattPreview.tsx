import type { CockpitState, WochenblattDocument } from '../../types/cockpit';
import { NathinMascotSvg } from '../layout/NathinBanner';

/**
 * Exakte 2-Seiten-A4-Schwarz-Weiss-Vorschau (Toner-Spar) im Layout des Originals.
 */
export function WochenblattPreview({
  doc,
  state,
}: {
  doc: WochenblattDocument;
  state: CockpitState;
}) {
  return (
    <div className="print-area space-y-6">
      {/* SEITE 1 A4 */}
      <div className="a4-page mx-auto w-full max-w-[210mm] rounded-lg border border-stone-300 bg-white p-5 text-[11px] leading-snug text-black shadow-sm sm:p-7">
        {/* Kopfzeile + Name + Wochenziel + Stundenplan */}
        <table className="w-full border-collapse border border-black">
          <tbody>
            <tr className="border-b border-black bg-neutral-100">
              <td colSpan={4} className="border-r border-black p-2 align-top">
                <div className="text-sm font-bold">
                  Wochenblatt KW {doc.weekNumber}
                </div>
                <div className="text-[10px]">
                  {state.meta.schoolName} · {state.meta.className}
                </div>
                <div className="mt-1">
                  Name: _______________________
                </div>
                <div className="mt-1 font-semibold">
                  Wochenziel: <span className="font-normal">{doc.weekGoal}</span>
                </div>
              </td>
              <td colSpan={3} className="p-2 align-top">
                <div className="font-bold">
                  Stundenplan (Hr. Elsässer) · {doc.dateRangeLabel}
                </div>
                <div className="text-[10px] font-semibold">
                  Erst ● GA, dann ★ EA!
                </div>
              </td>
            </tr>
            <tr className="border-b border-black bg-neutral-50 text-center text-[10px] font-bold">
              <td className="border-r border-black px-1 py-0.5">Zeit</td>
              <td className="border-r border-black px-1 py-0.5">Mo</td>
              <td className="border-r border-black px-1 py-0.5">Di</td>
              <td className="border-r border-black px-1 py-0.5">Mi</td>
              <td className="border-r border-black px-1 py-0.5">Do</td>
              <td colSpan={2} className="px-1 py-0.5">Fr</td>
            </tr>
            {[
              ['07:25–08:10', '', '', '', '', 'M&I (B)'],
              ['08:15–09:00', '', '', '', '', 'Deutsch'],
              ['09:05–09:50', '', '', '', '', 'Franz.'],
              ['10:10–11:15', '', '', '', '', 'NMG + Ritual'],
              ['14:35–15:20', 'Franz.', '', '', '', ''],
              ['15:35–16:20', 'M&I (A)', '', '', '', ''],
            ].map((row, idx) => (
              <tr key={idx} className="border-b border-black text-center text-[10px]">
                <td className="border-r border-black px-1 py-0.5 font-mono">{row[0]}</td>
                <td className="border-r border-black px-1 py-0.5 font-medium">{row[1]}</td>
                <td className="border-r border-black px-1 py-0.5">{row[2]}</td>
                <td className="border-r border-black px-1 py-0.5">{row[3]}</td>
                <td className="border-r border-black px-1 py-0.5">{row[4]}</td>
                <td colSpan={2} className="px-1 py-0.5 font-medium">{row[5]}</td>
              </tr>
            ))}
          </tbody>
        </table>

        <p className="my-2 text-center text-[10px] font-semibold">
          ○ Basis = Einstieg · ● Oben = Grundanspruch (Pflicht für alle) · ★ Seite 2 = Erweiterter Anspruch (ca. 40 Min.)
        </p>

        {/* ● Grundanspruch Tabelle */}
        <table className="w-full border-collapse border border-black">
          <thead>
            <tr className="border-b border-black bg-neutral-100 text-left text-[10px] font-bold">
              <th className="w-16 border-r border-black p-1.5">Fach</th>
              <th className="border-r border-black p-1.5">
                Auftrag (○ Basis & ● Grundanspruch — Pflicht für alle)
              </th>
              <th className="w-20 border-r border-black p-1.5 text-center">Kontrolle</th>
              <th className="w-16 border-r border-black p-1.5 text-center">Wie gut?</th>
              <th className="w-14 p-1.5 text-center">Visum</th>
            </tr>
          </thead>
          <tbody>
            <tr className="border-b border-black text-[10px]">
              <td className="border-r border-black p-1.5 font-bold">
                Kor.
                <div className="font-normal">bis Fr</div>
              </td>
              <td className="border-r border-black p-1.5">
                <div className="font-semibold">
                  Unterschrift vom letzten Wochenblatt & von Prüfungen zeigen
                </div>
                <div>☐ Hast du noch Korrekturen? Verbessere sie sauber bis Freitag!</div>
              </td>
              <td className="border-r border-black p-1.5 text-center">
                ☐ Erledigt
                <div className="text-[9px]">☐ Korrekturen</div>
              </td>
              <td className="border-r border-black p-1.5 text-center">—</td>
              <td className="p-1.5" />
            </tr>

            {doc.gaRows.map((row) => (
              <tr key={row.id} className="border-b border-black align-top">
                <td className="border-r border-black p-1.5 font-bold">
                  <div>{row.subjectShort}</div>
                  <div className="text-[9px] font-normal">{row.timingLabel}</div>
                  {row.isCarryOver && (
                    <div className="mt-0.5 text-[9px] font-bold uppercase">[Übertrag]</div>
                  )}
                </td>
                <td className="border-r border-black p-1.5">
                  <div className="font-bold">{row.topicTitle}</div>
                  {row.basisText && (
                    <div className="mt-0.5 text-[10px]">
                      <span className="font-semibold">○ Basis:</span> {row.basisText}
                    </div>
                  )}
                  <div className="mt-1 space-y-0.5">
                    {row.tasks.map((t, i) => (
                      <div key={i}>☐ {t}</div>
                    ))}
                  </div>
                </td>
                <td className="border-r border-black p-1.5 text-center text-[10px]">
                  <div>☐ Erledigt</div>
                  <div className="mt-1 text-[9px]">☐ Korrigiert</div>
                </td>
                <td className="border-r border-black p-1.5 text-center text-[10px]">
                  ○ ○ ○
                </td>
                <td className="p-1.5" />
              </tr>
            ))}
          </tbody>
        </table>

        <div className="mt-2 flex items-center justify-between text-[9px] text-neutral-600">
          <span>Seite 1 von 2 · Wochenblatt KW {doc.weekNumber} (S/W Toner-Spar)</span>
          <span>Schulhaus Plänke · 5. Klasse</span>
        </div>
      </div>

      {/* SEITE 2 A4 */}
      <div className="a4-page mx-auto w-full max-w-[210mm] rounded-lg border border-stone-300 bg-white p-5 text-[11px] leading-snug text-black shadow-sm sm:p-7">
        {/* ★ Erweiterter Anspruch */}
        <table className="w-full border-collapse border border-black">
          <thead>
            <tr className="border-b border-black bg-neutral-100 text-left text-[10px] font-bold">
              <th className="w-16 border-r border-black p-1.5">Fach</th>
              <th className="border-r border-black p-1.5">
                Auftrag (★ Erweiterter Anspruch — «Schon fertig?»-Zusatz, ca. 40 Min.)
              </th>
              <th className="w-20 border-r border-black p-1.5 text-center">Kontrolle</th>
              <th className="w-16 border-r border-black p-1.5 text-center">Wie gut?</th>
              <th className="w-14 p-1.5 text-center">Visum</th>
            </tr>
          </thead>
          <tbody>
            {doc.eaRows.map((row) => (
              <tr key={row.id} className="border-b border-black align-top">
                <td className="border-r border-black p-1.5 font-bold">
                  <div>{row.subjectShort}</div>
                  <div className="text-[9px] font-normal">Zeit: {row.timingLabel}</div>
                </td>
                <td className="border-r border-black p-1.5">
                  <div className="font-bold">{row.topicTitle}</div>
                  <div className="mt-1 space-y-0.5">
                    {row.tasks.map((t, i) => (
                      <div key={i}>☐ {t}</div>
                    ))}
                  </div>
                </td>
                <td className="border-r border-black p-1.5 text-center text-[10px]">
                  <div>☐ Erledigt</div>
                  <div className="mt-1 text-[9px]">☐ Korrigiert</div>
                </td>
                <td className="border-r border-black p-1.5 text-center text-[10px]">
                  ○ ○ ○
                </td>
                <td className="p-1.5" />
              </tr>
            ))}
          </tbody>
        </table>

        {/* Notizfeld */}
        <div className="mt-2.5 border border-black p-2">
          <div className="text-[10px] font-semibold">
            Platz für deine Notizen, Vokabel-Übungen, Wortproben & Skizzen:
          </div>
          <div className="h-12" />
        </div>

        {/* Überfachliche Kompetenzen */}
        <table className="mt-2.5 w-full border-collapse border border-black text-center text-[10px]">
          <thead>
            <tr className="border-b border-black bg-neutral-100">
              <th colSpan={4} className="p-1 font-bold">
                Überfachliche Kompetenzen (0 = ungenügend · 1 = genügend · 2 = gut · 3 = sehr gut)
              </th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td className="w-1/4 border-r border-black p-1.5">Fleiss: ____</td>
              <td className="w-1/4 border-r border-black p-1.5">Verhalten: ____</td>
              <td className="w-1/4 border-r border-black p-1.5">Beteiligung: ____</td>
              <td className="w-1/4 p-1.5">Sorgfalt & Heft: ____</td>
            </tr>
          </tbody>
        </table>

        {/* Hausaufgaben-Box (4-Säulen) & Unterschriften */}
        <table className="mt-2.5 w-full border-collapse border border-black text-[10px]">
          <thead>
            <tr className="border-b border-black bg-neutral-100 text-left">
              <th className="w-2/3 border-r border-black p-1.5">
                Nicht vergessen & Hausaufgaben in dieser Woche (4-Säulen-HA)!
              </th>
              <th className="w-1/3 p-1.5">Unterschriften</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td rowSpan={2} className="border-r border-black p-2 align-top">
                {doc.haBox}
              </td>
              <td className="border-b border-black p-2">
                Lehrperson: _______________________
              </td>
            </tr>
            <tr>
              <td className="p-2">Eltern: ___________________________</td>
            </tr>
          </tbody>
        </table>

        {/* Wichtige Infos */}
        <div className="mt-2.5 border border-black p-2 text-[10px]">
          <div className="font-bold">Wichtige Infos in dieser Woche (KW {doc.weekNumber})</div>
          <ul className="mt-0.5 list-inside list-disc space-y-0.5">
            {doc.importantInfos.map((info, i) => (
              <li key={i}>{info}</li>
            ))}
          </ul>
        </div>

        {/* Ausblick nächste Woche */}
        <table className="mt-2.5 w-full border-collapse border border-black text-[10px]">
          <thead>
            <tr className="border-b border-black bg-neutral-100 text-left">
              <th colSpan={3} className="p-1.5 font-bold">
                Ausblick auf nächste Woche (KW {doc.weekNumber + 1}) — Prüfungen, Themen & Spezielles
              </th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td className="w-1/3 border-r border-black p-1.5 align-top">
                <div className="font-bold">Prüfungen & Präsentationen</div>
                <div>{doc.nextWeekPreview.exams}</div>
              </td>
              <td className="w-1/3 border-r border-black p-1.5 align-top">
                <div className="font-bold">Neue Themen im Unterricht</div>
                <div>{doc.nextWeekPreview.topics}</div>
              </td>
              <td className="w-1/3 p-1.5 align-top">
                <div className="font-bold">Spezielle Anlässe & Hinweise</div>
                <div>{doc.nextWeekPreview.specials}</div>
              </td>
            </tr>
          </tbody>
        </table>

        {/* Wochen-Rätsel / Detektiv Nathin / Unnützes Wissen */}
        <table className="mt-2.5 w-full border-collapse border border-black text-[10px]">
          <thead>
            <tr className="border-b border-black bg-neutral-100 text-left">
              <th className="w-2/5 border-r border-black p-1.5">Wochen-Rätsel</th>
              <th className="w-1/5 border-r border-black p-1.5 text-center">Detektiv Nathin</th>
              <th className="w-2/5 p-1.5">Unnützes Wissen zum Staunen</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td className="border-r border-black p-1.5 align-top">{doc.riddle}</td>
              <td className="border-r border-black p-1.5 text-center align-middle">
                {doc.includeNathin ? (
                  <div className="flex flex-col items-center">
                    <NathinMascotSvg className="h-10 w-10 grayscale" />
                    <span className="text-[8px]">Bis nächste Woche!</span>
                  </div>
                ) : (
                  <span className="text-[9px] text-neutral-500">—</span>
                )}
              </td>
              <td className="p-1.5 align-top">{doc.funFact}</td>
            </tr>
          </tbody>
        </table>

        <div className="mt-2 flex items-center justify-between text-[9px] text-neutral-600">
          <span>Seite 2 von 2 · Wochenblatt KW {doc.weekNumber} (S/W Toner-Spar)</span>
          <span>Schulhaus Plänke · 5. Klasse</span>
        </div>
      </div>
    </div>
  );
}
