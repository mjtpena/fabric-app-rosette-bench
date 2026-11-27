import { useCallback, useMemo } from 'react';
import { useAsync, usePolling } from '@x10/shared/lib';
import { AppShell, useApp } from '@x10/shared/runtime';
import {
  Badge,
  DataState,
  PageHeader,
  Stat,
  StatStrip,
  Table,
  TableWrap,
  Td,
  Th,
  Tr,
} from '@x10/shared/ui';

import type { Schema } from '../model';
import { NORMALISE_MIN_ENTRIES, OUTLIER_SD } from '../domain/config';
import { computeStandings } from '../domain/rules';
import { loadShowData } from '../domain/store';

export function PanelPage() {
  const { store } = useApp<Schema>();
  const load = useCallback(() => loadShowData(store), [store]);
  const state = useAsync(load, [load]);
  usePolling(state.reload, 5000);

  const standings = useMemo(() => {
    if (!state.data) return null;
    return computeStandings(state.data.entries, state.data.criteria, state.data.panel, state.data.scores);
  }, [state.data]);

  return (
    <AppShell>
      <div className="max-w-6xl mx-auto p-4 md:p-6 space-y-6">
        <PageHeader
          title="Panel"
          subtitle={`Judge calibration, z-score normalisation (min ${NORMALISE_MIN_ENTRIES} entries), and team recusals`}
        />

        <DataState state={state} isEmpty={() => !standings}>
          {() =>
            standings ? (
              <div className="space-y-6">
                <StatStrip>
                  <Stat label="Panel mean" value={standings.panelMean.toFixed(1)} />
                  <Stat label="Panel SD" value={standings.panelSd.toFixed(1)} />
                  <Stat label="Outlier threshold" value={`±${OUTLIER_SD} SD`} />
                </StatStrip>

                <TableWrap>
                  <Table>
                    <thead>
                      <Tr>
                        <Th>Judge</Th>
                        <Th>Team (Recusal)</Th>
                        <Th numeric>Entries</Th>
                        <Th numeric>Raw Mean</Th>
                        <Th numeric>SD</Th>
                        <Th numeric>z-Offset</Th>
                        <Th>Calibration</Th>
                      </Tr>
                    </thead>
                    <tbody>
                      {standings.judges.map((j) => (
                        <Tr key={j.judgeSub}>
                          <Td className="font-medium">{j.judgeName}</Td>
                          <Td>{j.team}</Td>
                          <Td numeric>{j.entriesScored}</Td>
                          <Td numeric>{j.mean.toFixed(1)}</Td>
                          <Td numeric>{j.sd.toFixed(1)}</Td>
                          <Td numeric>{j.zOffset >= 0 ? `+${j.zOffset.toFixed(1)}` : j.zOffset.toFixed(1)}</Td>
                          <Td>
                            <Badge tone={j.flag === 'balanced' ? 'ok' : 'warn'}>
                              {j.flag === 'harsh'
                                ? 'Harsh (normalised)'
                                : j.flag === 'generous'
                                  ? 'Generous (normalised)'
                                  : j.normalised
                                    ? 'Balanced'
                                    : 'Raw (< 5 entries)'}
                            </Badge>
                          </Td>
                        </Tr>
                      ))}
                    </tbody>
                  </Table>
                </TableWrap>
              </div>
            ) : null
          }
        </DataState>
      </div>
    </AppShell>
  );
}
