import { motion } from 'framer-motion';
import { ArrowLeftRight } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { resolveSupportedLocale, type SupportedLocale } from '../../i18n/locale';
import { formatInt } from '../../utils/format';
import { AnimatedNumber } from '../AnimatedNumber';
import { SafeName } from '../SafeName';
import {
  layoutReplyLabels,
  REPLY_GRAPH_CENTER,
  REPLY_GRAPH_RING_RADIUS,
} from './replyGraphLabels';
import type { SlideProps } from './TotalSlide';

export function ReplyGraphSlide({ stats, blurNames, staticMode }: SlideProps) {
  const { t, i18n } = useTranslation();
  const locale: SupportedLocale = resolveSupportedLocale(i18n.language);
  const graph = stats.replies;
  if (!graph) return null;

  const nodes = graph.nodes;
  const cx = REPLY_GRAPH_CENTER;
  const cy = REPLY_GRAPH_CENTER;
  const radius = REPLY_GRAPH_RING_RADIUS;

  const posMap = new Map<string, { x: number; y: number; angle: number }>();
  nodes.forEach((node, idx) => {
    const angle = (idx / nodes.length) * Math.PI * 2 - Math.PI / 2;
    posMap.set(node.id, {
      x: cx + Math.cos(angle) * radius,
      y: cy + Math.sin(angle) * radius,
      angle,
    });
  });

  const maxEdge = Math.max(1, ...graph.edges.map((e) => e.count));
  const maxNode = Math.max(1, ...nodes.map((n) => n.total));

  const labelLayouts = layoutReplyLabels(
    nodes.map((node) => {
      const pos = posMap.get(node.id)!;
      return {
        id: node.id,
        name: node.name,
        x: pos.x,
        y: pos.y,
        angle: pos.angle,
        r: 13 + (node.total / maxNode) * 10,
      };
    }),
    blurNames,
  );

  const anim = (delay: number) =>
    staticMode
      ? {}
      : {
          initial: { opacity: 0, y: 16 },
          animate: { opacity: 1, y: 0 },
          transition: { duration: 0.55, delay, ease: [0.16, 1, 0.3, 1] as const },
        };

  return (
    <div className="slide slide-replies">
      <motion.div className="slide-kicker" {...anim(0.02)}>
        <span className="slide-pill accent-orange">{t('slides.replies.pill')}</span>
        <span className="slide-kicker-text">{t('slides.replies.kicker')}</span>
      </motion.div>

      <motion.div className="replies-head" {...anim(0.08)}>
        <div className="replies-big-num">
          <AnimatedNumber value={graph.totalCrossReplies} staticMode={staticMode} duration={1} />
        </div>
        <div className="replies-sub">{t('slides.replies.sub')}</div>
      </motion.div>

      <motion.div className="replies-graph-wrap" {...anim(0.18)}>
        <svg viewBox="0 0 360 360" className="replies-graph-svg" role="img" aria-label={t('slides.replies.graphAria')}>
          <circle cx={cx} cy={cy} r={radius} fill="none" stroke="rgba(255,255,255,0.08)" strokeWidth="1" strokeDasharray="4 7" />

          {/* Curved edges drawn toward center */}
          {graph.edges.map((edge, idx) => {
            const p1 = posMap.get(edge.fromId);
            const p2 = posMap.get(edge.toId);
            if (!p1 || !p2) return null;
            const strength = edge.count / maxEdge;
            const strokeW = 1.5 + strength * 6.5;
            const opacity = 0.18 + strength * 0.68;
            // Offset control point slightly so A->B and B->A don't fully overlap
            const mx = (p1.x + p2.x) / 2;
            const my = (p1.y + p2.y) / 2;
            const pull = 0.58;
            const cpx = mx * (1 - pull) + cx * pull + (edge.fromId < edge.toId ? 10 : -10);
            const cpy = my * (1 - pull) + cy * pull + (edge.fromId < edge.toId ? -8 : 8);
            const fromNode = nodes.find((n) => n.id === edge.fromId);

            return (
              <path
                key={`${edge.fromId}-${edge.toId}-${idx}`}
                d={`M ${p1.x} ${p1.y} Q ${cpx} ${cpy} ${p2.x} ${p2.y}`}
                fill="none"
                stroke={fromNode?.color ?? '#FF922B'}
                strokeWidth={strokeW}
                strokeOpacity={opacity}
                strokeLinecap="round"
              />
            );
          })}

          {/* Nodes */}
          {nodes.map((node) => {
            const pos = posMap.get(node.id)!;
            const r = 13 + (node.total / maxNode) * 10;
            const label = labelLayouts.get(node.id)!;
            return (
              <g key={node.id}>
                <circle cx={pos.x} cy={pos.y} r={r + 4} fill={node.color} opacity={0.2} />
                <circle cx={pos.x} cy={pos.y} r={r} fill="#0c0705" stroke={node.color} strokeWidth="3" />
                <text
                  x={pos.x}
                  y={pos.y + 4}
                  textAnchor="middle"
                  fill="#FFFFFF"
                  fontSize="9.5"
                  fontFamily="JetBrains Mono, monospace"
                  fontWeight="700"
                >
                  {formatInt(node.total, locale)}
                </text>
                <text
                  x={label.x}
                  y={label.y}
                  textAnchor={label.anchor}
                  fill="#FFFFFF"
                  fontSize="11.5"
                  fontFamily="Manrope, sans-serif"
                  fontWeight="700"
                  style={blurNames ? { opacity: 0.45 } : undefined}
                >
                  {label.text}
                </text>
              </g>
            );
          })}
        </svg>
      </motion.div>

      {graph.topDuo && (
        <motion.div className="duo-spotlight" {...anim(0.38)}>
          <div className="duo-label">
            <ArrowLeftRight /> {t('slides.replies.duoTitle')}
          </div>
          <div className="duo-names">
            <SafeName name={graph.topDuo.aName} blur={blurNames} />
            <span className="duo-amp">×</span>
            <SafeName name={graph.topDuo.bName} blur={blurNames} />
          </div>
          <div className="duo-meta">
            {t('slides.replies.duoMeta', { count: graph.topDuo.total, formattedTotal: formatInt(graph.topDuo.total, locale), formattedA: formatInt(graph.topDuo.aToB, locale), formattedB: formatInt(graph.topDuo.bToA, locale) })}
          </div>
        </motion.div>
      )}
    </div>
  );
}
