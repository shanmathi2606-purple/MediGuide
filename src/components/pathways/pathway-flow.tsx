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
              ? '#00d4ff'
              : '#334155',
        },
        labelStyle: { fill: '#94a3b8', fontWeight: 600 },
      })),
    [nodes, pathway.edges, selectedStrategy],
  );

  const handleNodeClick: NodeMouseHandler = (_, node) => {
    onSelectNode(node.data as unknown as PathwayNode);
  };

  return (
    <div className="h-[620px] overflow-hidden rounded-2xl border border-[var(--border)] bg-[var(--bg-card)] shadow-[var(--shadow-glow)]">
      <ReactFlow
        fitView
        nodes={nodes}
        edges={edges}
        nodeTypes={nodeTypes}
        onNodeClick={handleNodeClick}
        proOptions={{ hideAttribution: true }}
      >
        <Background gap={18} size={1} color="#1e293b" />
        <MiniMap
          zoomable
          pannable
          style={{ backgroundColor: '#0c1220' }}
          maskColor="rgba(6,10,20,0.7)"
        />
        <Controls />
      </ReactFlow>
    </div>
  );
}
