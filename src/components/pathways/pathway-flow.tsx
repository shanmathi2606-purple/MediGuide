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
    () =>
      pathway.nodes.map((node, index) => ({
        id: node.id,
        position: { x: (index % 2) * 320, y: index * 130 },
        type: 'pathwayNode',
        data: {
          ...node,
          selectedStrategy,
          strategyMatch: matchesStrategy(node, selectedStrategy),
        } as FlowNodeData,
        draggable: false,
      })),
    [pathway.nodes, selectedStrategy],
  );

  const edges = useMemo<Edge[]>(
    () =>
      pathway.edges.map((edge) => ({
        id: edge.id,
        source: edge.source,
        target: edge.target,
        label: edge.label || edge.condition,
        animated: true,
        markerEnd: { type: MarkerType.ArrowClosed },
        style: {
          strokeWidth: 2,
          stroke:
            selectedStrategy &&
            nodes.find((node) => node.id === edge.source)?.data.strategyMatch &&
            nodes.find((node) => node.id === edge.target)?.data.strategyMatch
              ? 'var(--accent)'
              : 'var(--line-strong)',
        },
        labelStyle: { fill: 'var(--fg-muted)', fontWeight: 600 },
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
