import { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import * as d3 from 'd3-force';

const TYPE_STYLE = {
  Product: { color: '#4f46e5', shape: 'circle', r: 17, label: 'Product' },
  Component: { color: '#2563eb', shape: 'rect', r: 11, label: 'Component' },
  Material: { color: '#0d9488', shape: 'diamond', r: 9, label: 'Material' },
  Supplier: { color: '#ea580c', shape: 'triangle', r: 13, label: 'Supplier' },
};
const DEFAULT_STYLE = { color: '#8a94a3', shape: 'circle', r: 10, label: 'Node' };

export default function GraphView({ nodes, edges }) {
  const svgRef = useRef(null);
  const [graph, setGraph] = useState(nodes); // re-render on ticks
  const [hover, setHover] = useState(null);
  const navigate = useNavigate();

  useEffect(() => {
    const svg = svgRef.current;
    const width = svg.clientWidth || 900;
    const height = svg.clientHeight || 560;

    const simNodes = nodes.map((n) => ({ ...n }));
    const simEdges = edges.map((e, i) => ({
      source: simNodes.find((n) => n.id === e.source),
      target: simNodes.find((n) => n.id === e.target),
      type: e.type,
      key: i,
    })).filter((e) => e.source && e.target);

    const simulation = d3
      .forceSimulation(simNodes)
      .force('link', d3.forceLink(simEdges).id((d) => d.id).distance(90).strength(0.5))
      .force('charge', d3.forceManyBody().strength(-260))
      .force('center', d3.forceCenter(width / 2, height / 2))
      .force('collide', d3.forceCollide(34))
      .alphaDecay(0.03);

    // Re-center if we have a root/product node.
    const root = simNodes.find((n) => n.root);
    if (root) {
      simulation.force('center', d3.forceCenter(width / 2, height / 2));
    }

    simulation.on('tick', () => setGraph([...simNodes]));
    return () => simulation.stop();
  }, [nodes, edges]);

  const degreeById = useMemo(() => {
    const m = new Map();
    for (const e of edges) {
      m.set(e.source, (m.get(e.source) || 0) + 1);
      m.set(e.target, (m.get(e.target) || 0) + 1);
    }
    return m;
  }, [edges]);

  const neighbours = useMemo(() => {
    if (!hover) return new Set();
    return new Set([
      ...edges.filter((e) => e.source === hover.id).map((e) => e.target),
      ...edges.filter((e) => e.target === hover.id).map((e) => e.source),
      hover.id,
    ]);
  }, [hover, edges]);

  const styleOf = (n) => TYPE_STYLE[n.label] || DEFAULT_STYLE;
  const radiusOf = (n) => {
    const base = styleOf(n).r;
    const deg = degreeById.get(n.id) || 0;
    return n.root ? base + 3 : Math.min(base + deg * 0.8, 16);
  };

  const shape = (n) => {
    const style = styleOf(n);
    const r = radiusOf(n);
    const dim = hover && !neighbours.has(n.id) ? 0.25 : 1;
    if (style.shape === 'rect') {
      return <rect x={-r} y={-r} width={r * 2} height={r * 2} rx={3} fill={style.color} opacity={dim} />;
    }
    if (style.shape === 'diamond') {
      return <path d={`M0 ${-r} L${r} 0 L0 ${r} L${-r} Z`} fill={style.color} opacity={dim} />;
    }
    if (style.shape === 'triangle') {
      return <path d={`M0 ${-r - 2} L${r} ${r - 2} L${-r} ${r - 2} Z`} fill={style.color} opacity={dim} />;
    }
    return <circle r={r} fill={style.color} opacity={dim} />;
  };

  const onNodeClick = (n) => {
    if (n.label === 'Product') navigate(`/products/${n.id}`);
    else if (n.label === 'Supplier') navigate(`/suppliers/${n.id}`);
  };

  const tip = hover
    ? {
        x: Math.min(Math.max(hover.x, 60), (svgRef.current?.clientWidth || 900) - 60),
        y: Math.min(Math.max(hover.y - 40, 20), (svgRef.current?.clientHeight || 560) - 20),
        text: `${hover.name} · ${styleOf(hover).label}${hover.country ? ` · ${hover.country}` : ''}`,
      }
    : null;

  return (
    <div className="graph-card card">
      <div className="graph-wrap">
        <span className="graph-hint">Hover to highlight · click a node to inspect</span>
        <svg ref={svgRef} viewBox="0 0 900 560" preserveAspectRatio="xMidYMid meet">
          <defs>
            <marker id="arrow-requires" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
              <path d="M0 0 L10 5 L0 10 Z" fill="#94a3b8" />
            </marker>
            <marker id="arrow-supplies" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
              <path d="M0 0 L10 5 L0 10 Z" fill="#f59e0b" />
            </marker>
          </defs>

          {graph.map((n) =>
            edges
              .filter((e) => e.source === n.id)
              .map((e) => {
                const target = graph.find((t) => t.id === e.target);
                if (!target) return null;
                const dim = hover && !neighbours.has(e.source) ? 0.15 : 1;
                const isSupplies = e.type === 'SUPPLIES';
                return (
                  <line
                    key={e.key ?? `${e.source}-${e.target}`}
                    x1={n.x}
                    y1={n.y}
                    x2={target.x}
                    y2={target.y}
                    stroke={isSupplies ? '#f59e0b' : '#94a3b8'}
                    strokeOpacity={dim}
                    strokeWidth={isSupplies ? 1.6 : 1.3}
                    strokeDasharray={isSupplies ? '5 4' : undefined}
                    markerEnd={`url(#arrow-${isSupplies ? 'supplies' : 'requires'})`}
                  />
                );
              })
          )}

          {graph.map((n) => (
            <g
              key={n.id}
              transform={`translate(${n.x},${n.y})`}
              style={{ cursor: n.label === 'Supplier' || n.label === 'Product' ? 'pointer' : 'default' }}
              onMouseEnter={() => setHover(n)}
              onMouseLeave={() => setHover(null)}
              onMouseDown={() => onNodeClick(n)}
            >
              {shape(n)}
              <text
                y={radiusOf(n) + 14}
                textAnchor="middle"
                fontSize={11}
                fill={hover && !neighbours.has(n.id) ? '#c3c9d2' : '#475569'}
                fontWeight={n.root ? 700 : 500}
              >
                {n.name}
              </text>
            </g>
          ))}

          {tip && (
            <g transform={`translate(${tip.x},${tip.y})`} pointerEvents="none">
              <rect x={-tip.text.length * 3.6 - 12} y={-26} width={tip.text.length * 7.2 + 24} height={24} rx={6} fill="#1a2230" />
              <text textAnchor="middle" y={-9} fontSize={12} fill="#fff">{tip.text}</text>
            </g>
          )}
        </svg>
      </div>
      <div className="graph-legend">
        {Object.entries(TYPE_STYLE).map(([k, v]) => (
          <span key={k}>
            <span className="legend-dot" style={{ background: v.color }} />
            {v.label}
          </span>
        ))}
        <span>
          <span className="legend-dot" style={{ background: '#94a3b8' }} />
          requires
        </span>
        <span>
          <span className="legend-dot" style={{ background: '#f59e0b' }} />
          supplies
        </span>
      </div>
    </div>
  );
}