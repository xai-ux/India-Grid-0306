import {
  Activity,
  ArrowRight,
  BatteryCharging,
  Check,
  Clock3,
  Home,
  IndianRupee,
  ShieldCheck,
  Users,
  Zap,
} from "lucide-react";

type PlannerFeeder = { id: string; name: string; time: string };

export type NeighborhoodProfile = {
  feeder: PlannerFeeder;
  homes: number;
  businesses: number;
  rooftopSolarKw: number;
  batteryKw: number;
  batteryKwh: number;
  peakGapKw: number;
  lowIncomePriorityPct: number;
};

type Props = {
  regionName: string;
  neighborhoods: NeighborhoodProfile[];
  selectedNeighborhood: NeighborhoodProfile;
  onSelectNeighborhood: (id: string) => void;
  enrollmentPct: number;
  onEnrollmentChange: (value: number) => void;
  batteryDispatchKw: number;
  onBatteryChange: (value: number) => void;
  loadShiftPct: number;
  onLoadShiftChange: (value: number) => void;
  billCreditRupees: number;
  onBillCreditChange: (value: number) => void;
  prioritizeAccess: boolean;
  onPrioritizeAccessChange: (value: boolean) => void;
  protectEssentialLoads: boolean;
  onProtectEssentialLoadsChange: (value: boolean) => void;
  enrolledHomeCount: number;
  enrolledBusinessCount: number;
  demandResponseKw: number;
  estimatedFlexKw: number;
  flexGapCoveragePct: number;
  residualNeighborhoodGapKw: number;
  monthlyBillCreditPool: number;
  priorityHouseholds: number;
  queued: boolean;
  onQueue: () => void;
};

export default function NeighborhoodPlanner({
  regionName,
  neighborhoods,
  selectedNeighborhood,
  onSelectNeighborhood,
  enrollmentPct,
  onEnrollmentChange,
  batteryDispatchKw,
  onBatteryChange,
  loadShiftPct,
  onLoadShiftChange,
  billCreditRupees,
  onBillCreditChange,
  prioritizeAccess,
  onPrioritizeAccessChange,
  protectEssentialLoads,
  onProtectEssentialLoadsChange,
  enrolledHomeCount,
  enrolledBusinessCount,
  demandResponseKw,
  estimatedFlexKw,
  flexGapCoveragePct,
  residualNeighborhoodGapKw,
  monthlyBillCreditPool,
  priorityHouseholds,
  queued,
  onQueue,
}: Props) {
  const { feeder } = selectedNeighborhood;

  return (
    <div className="programs-layout">
      <section className="program-promise">
        <div className="program-promise-icon"><Home size={20} /></div>
        <div className="program-promise-copy">
          <div className="panel-kicker">NEIGHBOURHOOD FLEXIBILITY PROGRAM · PILOT CONCEPT</div>
          <h2>Keep households powered—without pricing people out.</h2>
          <p>Bring shared storage, rooftop solar and voluntary load shifts together where the evening gap appears. Start small at a feeder; scale when the data and community say it works.</p>
        </div>
        <div className="program-photo">
          <img src="/manus-storage/india-community-rooftop-solar_a281d8ff.jpg" alt="Indian homes with rooftop solar, illustrating a neighbourhood energy program" />
          <span>ROOFTOP SOLAR · ILLUSTRATIVE</span>
        </div>
      </section>

      <div className="program-workspace">
        <section className="panel planner-panel">
          <div className="panel-heading table-heading">
            <div>
              <div className="panel-kicker"><span className="eyebrow-dot" />PILOT DESIGNER · {regionName.toUpperCase()}</div>
              <h2>Model one neighbourhood</h2>
              <p className="panel-subtitle">Change assumptions and see flexible capacity, the remaining gap and the affordability budget move together.</p>
            </div>
            <span className="synthetic-chip">SYNTHETIC</span>
          </div>

          <label className="neighborhood-select-label">
            FEEDER / COMMUNITY
            <select aria-label="Select a neighborhood to plan" value={feeder.id} onChange={(event) => onSelectNeighborhood(event.target.value)}>
              {neighborhoods.map((item) => <option key={item.feeder.id} value={item.feeder.id}>{item.feeder.name} · {item.feeder.id}</option>)}
            </select>
          </label>

          <div className="resource-snapshot">
            <div><span>HOUSEHOLDS</span><b>{selectedNeighborhood.homes.toLocaleString("en-IN")}</b></div>
            <div><span>SMALL BUSINESSES</span><b>{selectedNeighborhood.businesses}</b></div>
            <div><span>ROOFTOP SOLAR</span><b>{selectedNeighborhood.rooftopSolarKw}<small> kW</small></b></div>
            <div><span>EVENING GAP · DEMO</span><b>{selectedNeighborhood.peakGapKw}<small> kW</small></b></div>
          </div>

          <div className="planner-controls">
            <label className="planner-range">
              <span><b>Opt-in household participation</b><strong>{enrollmentPct}%</strong></span>
              <small>Enrolled homes: {enrolledHomeCount.toLocaleString("en-IN")} of {selectedNeighborhood.homes.toLocaleString("en-IN")}</small>
              <input aria-label="Opt-in household participation percent" type="range" min="0" max="100" step="5" value={enrollmentPct} onChange={(event) => onEnrollmentChange(Number(event.target.value))} />
              <i><span>0% · start with volunteers</span><span>100%</span></i>
            </label>
            <label className="planner-range">
              <span><b>Shared battery dispatch</b><strong>{batteryDispatchKw} kW</strong></span>
              <small>{selectedNeighborhood.batteryKwh} kWh community battery · {selectedNeighborhood.batteryKw} kW power limit</small>
              <input aria-label="Shared battery dispatch kilowatts" type="range" min="0" max={selectedNeighborhood.batteryKw} step="10" value={batteryDispatchKw} onChange={(event) => onBatteryChange(Number(event.target.value))} />
              <i><span>0 kW</span><span>{selectedNeighborhood.batteryKw} kW</span></i>
            </label>
            <label className="planner-range">
              <span><b>Flexible load offered</b><strong>{loadShiftPct}%</strong></span>
              <small>{demandResponseKw} kW event response · voluntary, time-bound shift</small>
              <input aria-label="Flexible load participation percent" type="range" min="0" max="100" step="5" value={loadShiftPct} onChange={(event) => onLoadShiftChange(Number(event.target.value))} />
              <i><span>0% · no shift</span><span>100% of opted-in load</span></i>
            </label>
            <label className="planner-range">
              <span><b>Illustrative monthly home credit</b><strong>₹{billCreditRupees.toLocaleString("en-IN")}</strong></span>
              <small>Budget assumption per participating household · not a guaranteed saving</small>
              <input aria-label="Monthly bill credit per participating home" type="range" min="100" max="1000" step="50" value={billCreditRupees} onChange={(event) => onBillCreditChange(Number(event.target.value))} />
              <i><span>₹100</span><span>₹1,000 / home / month</span></i>
            </label>
          </div>

          <div className="protection-controls">
            <label><input type="checkbox" checked={prioritizeAccess} onChange={(event) => onPrioritizeAccessChange(event.target.checked)} /><span><b>Prioritise low-income households</b><small>{priorityHouseholds.toLocaleString("en-IN")} priority homes in this illustrative feeder pool</small></span></label>
            <label><input type="checkbox" checked={protectEssentialLoads} onChange={(event) => onProtectEssentialLoadsChange(event.target.checked)} /><span><b>Protect essential loads</b><small>Never include medical, safety, or agreed critical services in a shift offer</small></span></label>
          </div>
        </section>

        <aside className="program-summary-column">
          <section className="panel outcome-card">
            <div className="panel-kicker"><span className="risk-pulse" />ILLUSTRATIVE PILOT OUTCOME</div>
            <h2>A more local reliability buffer.</h2>
            <div className="coverage-value"><b>{flexGapCoveragePct}<small>%</small></b><span>of this event’s {selectedNeighborhood.peakGapKw} kW gap<br />covered by the current offer</span></div>
            <div className="coverage-track"><i style={{ width: `${flexGapCoveragePct}%` }} /></div>
            <div className="capacity-equation">
              <span><BatteryCharging size={14} /> Shared storage <b>{batteryDispatchKw} kW</b></span>
              <span><Zap size={14} /> Flexible demand <b>{demandResponseKw} kW</b></span>
              <strong><span>Remaining gap</span><b>{residualNeighborhoodGapKw} kW</b></strong>
            </div>
            <p className="small-print">Screening math only. It assumes enrolled assets are available during the event; feeder constraints, forecast uncertainty, rebound and customer protections require validation before a real pilot.</p>
          </section>

          <section className="panel affordability-card">
            <div className="affordability-icon"><IndianRupee size={17} /></div>
            <div className="panel-kicker">AFFORDABILITY CHECK</div>
            <h2>Show the community what participation means.</h2>
            <div className="credit-pool"><span>Illustrative monthly credit pool</span><b>₹{monthlyBillCreditPool.toLocaleString("en-IN")}</b><small>{enrolledHomeCount.toLocaleString("en-IN")} opted-in homes × ₹{billCreditRupees.toLocaleString("en-IN")}</small></div>
            <div className="fairness-note"><ShieldCheck size={15} /><span>{prioritizeAccess ? `${priorityHouseholds.toLocaleString("en-IN")} priority homes are included in the outreach assumption.` : "Priority-first outreach is turned off in this scenario."} Bill credit shown as a program budget, not promised household savings.</span></div>
            <div className="privacy-note"><Users size={14} /><span>Plan on feeder-level aggregates; no household names or appliance-level schedules are modeled.</span></div>
          </section>
        </aside>
      </div>

      <section className="panel discom-signal-card">
        <div className="discom-signal-heading">
          <div className="network-symbol"><Activity size={17} /></div>
          <div><div className="panel-kicker">DISCOM-READY FEEDER SIGNAL · DRAFT</div><h2>One clear next step for the distribution team.</h2><p>Forecast → flag → coordinate locally → review the outcome. This is an operator hand-off preview—not a command to dispatch.</p></div>
        </div>
        <pre>{`${feeder.id} · ${feeder.name} · ${regionName}\nEvent window: ${feeder.time} | Indicative gap: ${selectedNeighborhood.peakGapKw} kW\nOpt-in flex offer: ${estimatedFlexKw} kW (${batteryDispatchKw} kW shared BESS + ${demandResponseKw} kW shiftable load)\nResidual screening gap: ${residualNeighborhoodGapKw} kW | Essential-load guard: ${protectEssentialLoads ? "ON" : "OFF"}\nPriority-first outreach: ${prioritizeAccess ? `${priorityHouseholds} homes` : "OFF"} | Monthly credit budget assumption: ₹${monthlyBillCreditPool.toLocaleString("en-IN")}`}</pre>
        <div className="discom-signal-footer">
          <span><ShieldCheck size={14} />Requires DISCOM review, community consent, and engineering validation before a real pilot.</span>
          <button className={`primary-action${queued ? " action-queued" : ""}`} onClick={onQueue}>{queued ? <><Check size={15} /> Draft added to review queue</> : <>Queue pilot brief for DISCOM review <ArrowRight size={15} /></>}</button>
        </div>
      </section>
    </div>
  );
}
