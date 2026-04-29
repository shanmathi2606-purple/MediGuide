'use client';

import { useMemo } from 'react';
import {
  Background,
  Controls,
  MarkerType,
  MiniMap,
  ReactFlow,
  type Edge,
  type Node,
  type NodeMouseHandler,
} from '@xyflow/react';
import '@xyflow/react/dist/style.css';
import type { PathwayNode, StagePathway } from '@/types';
import { PathwayNodeComponent } from './pathway-node';

const nodeTypes = {
  pathwayNode: PathwayNodeComponent,
};

type FlowNodeData = PathwayNode & Record<string, unknown>;

interface PathwayFlowProps {
  pathway: StagePathway;
  onSelectNode: (node: PathwayNode) => void;
  selectedStrategy?: string;
}

function matchesStrategy(node: PathwayNode, selectedStrategy?: string) {
  if (!selectedStrategy) return false;
  const lower = selectedStrategy.toLowerCase();
  return (
    node.guidelineRef.toLowerCase().includes(lower) ||
    node.citations.some((citation) => citation.source.toLowerCase().includes(lower))
  );
}

export function PathwayFlow({ pathway, onSelectNode, selectedStrategy }: PathwayFlowProps) {
  const nodes = useMemo<Node<FlowNodeData>[]>(
    () => {
      const columnGap = 380;
      const rowGap = 230;
      const baseX = 40;
      const baseY = 30;
      const total = pathway.nodes.length;

      return pathway.nodes.map((node, index) => ({
        id: node.id,
        // Compact two-column ordered grid:
        // 1: top-left, 2: top-right, 3: next row left, 4: next row right, etc.
        position: {
          x: baseX + (index % 2) * columnGap,
          y: baseY + Math.floor(index / 2) * rowGap,
        },
        type: 'pathwayNode',
        data: {
          ...node,
          stepIndex: index + 1,
          totalSteps: total,
          flowDirection:
            index === total - 1
              ? null
              : index % 2 === 0
                ? 'right'
                : 'down',
          selectedStrategy,
          strategyMatch: matchesStrategy(node, selectedStrategy),
        } as FlowNodeData,
        draggable: false,
      }));
    },
    [pathway.nodes, selectedStrategy],
  );

  const edges = useMemo<Edge[]>(
    () =>
      pathway.edges.map((edge) => ({
        id: edge.id,
        source: edge.source,
        target: edge.target,
        animated: false,
        markerEnd: { type: MarkerType.ArrowClosed },
        style: {
          strokeWidth: 1.2,
          stroke:
            selectedStrategy &&
            nodes.find((node) => node.id === edge.source)?.data.strategyMatch &&
            nodes.find((node) => node.id === edge.target)?.data.strategyMatch
              ? 'color-mix(in srgb, var(--accent) 60%, var(--line-strong))'
              : 'color-mix(in srgb, var(--line-strong) 70%, transparent)',
          strokeDasharray: '4 5',
          opacity: 0.5,
        },
      })),
    [nodes, pathway.edges, selectedStrategy],
  );

  const handleNodeClick: NodeMouseHandler = (_, node) => {
    onSelectNode(node.data as unknown as PathwayNode);
  };

  return (
    <div className="h-[min(620px,68vh)] overflow-hidden rounded-2xl border border-[var(--border)] bg-[var(--bg-card)] shadow-[var(--shadow-glow)]">
      <ReactFlow
        fitView
        fitViewOptions={{ padding: 0.12, minZoom: 0.45, maxZoom: 1.2 }}
        nodes={nodes}
        edges={edges}
        nodeTypes={nodeTypes}
        onNodeClick={handleNodeClick}
        proOptions={{ hideAttribution: true }}
      >
        <Background gap={18} size={1} color="var(--line-soft)" />
        <MiniMap
          zoomable
          pannable
          style={{ backgroundColor: 'var(--bg-secondary)' }}
          maskColor="var(--glass)"
        />
        <Controls />
      </ReactFlow>
    </div>
  );
}
