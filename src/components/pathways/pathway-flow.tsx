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
}

export function PathwayFlow({ pathway, onSelectNode }: PathwayFlowProps) {
  const nodes = useMemo<Node<FlowNodeData>[]>(
    () =>
      pathway.nodes.map((node, index) => ({
        id: node.id,
        position: { x: (index % 2) * 320, y: index * 130 },
        type: 'pathwayNode',
        data: node as FlowNodeData,
        draggable: false,
      })),
    [pathway.nodes],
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
        style: { strokeWidth: 2, stroke: '#a8a29e' },
        labelStyle: { fill: '#78716c', fontWeight: 600 },
      })),
    [pathway.edges],
  );

  const handleNodeClick: NodeMouseHandler = (_, node) => {
    onSelectNode(node.data as unknown as PathwayNode);
  };

  return (
    <div className="h-[620px] overflow-hidden rounded-2xl border border-[var(--border)] bg-[var(--bg-card)]">
      <ReactFlow
        fitView
        nodes={nodes}
        edges={edges}
        nodeTypes={nodeTypes}
        onNodeClick={handleNodeClick}
        proOptions={{ hideAttribution: true }}
      >
        <Background gap={18} size={1} color="#e7e5e4" />
        <MiniMap zoomable pannable />
        <Controls />
      </ReactFlow>
    </div>
  );
}
