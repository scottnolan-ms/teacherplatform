type Props = {
  progress: string;
  participation: string;
  time: string;
  result: string;
  className?: string;
};

export function ReportSummaryMetrics({progress, participation, time, result, className}: Props) {
  const metrics = [
    {label: 'Progress avg', icon: 'progress', value: progress},
    {label: 'Participation', icon: 'students', value: participation},
    {label: 'Time avg', icon: 'time', value: time},
    {label: 'Result avg', icon: 'results', value: result},
  ];

  return <>{metrics.map(({label, icon, value}) => (
    <div key={label} className={className}>
      <span>{label}</span>
      <strong>
        <i className="rc-icon" aria-hidden="true" style={{maskImage: `url(/assets/recommendations/${icon}.svg)`}}/>
        {value}
      </strong>
    </div>
  ))}</>;
}
