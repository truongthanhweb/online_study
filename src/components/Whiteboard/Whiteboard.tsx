import React, { useRef, useEffect, useState, useCallback } from 'react';
import type { User, DrawingPath, WhiteboardAction, DrawingPoint } from '../../types';
import { socketService } from '../../services/socketService';
import { 
  Pen, 
  Eraser, 
  Square, 
  Circle, 
  Type, 
  Undo, 
  Trash2,
  Palette,
  Eye
} from 'lucide-react';
import './Whiteboard.css';

interface WhiteboardProps {
  user: User;
  isTeacher: boolean;
  classroomId: string;
}

const Whiteboard: React.FC<WhiteboardProps> = ({ user, isTeacher, classroomId }) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [isDrawing, setIsDrawing] = useState(false);
  const [currentTool, setCurrentTool] = useState<'pen' | 'eraser' | 'text' | 'rectangle' | 'circle'>('pen');
  const [currentColor, setCurrentColor] = useState('#000000');
  const [currentWidth, setCurrentWidth] = useState(2);
  const [paths, setPaths] = useState<DrawingPath[]>([]);
  const [currentPath, setCurrentPath] = useState<DrawingPoint[]>([]);

  const colors = [
    '#000000', '#FF0000', '#00FF00', '#0000FF', 
    '#FFFF00', '#FF00FF', '#00FFFF', '#FFA500',
    '#800080', '#008000', '#800000', '#000080'
  ];

  const widths = [1, 2, 4, 6, 8, 12];

  // Socket event handlers
  useEffect(() => {
    const handleWhiteboardAction = (action: WhiteboardAction) => {
      switch (action.type) {
        case 'draw':
          if (action.data) {
            setPaths(prev => [...prev, action.data as DrawingPath]);
          }
          break;
        case 'clear':
          setPaths([]);
          break;
        case 'undo':
          setPaths(prev => prev.slice(0, -1));
          break;
      }
    };

    const handleRoomStateUpdate = (roomState: any) => {
      // Load existing whiteboard actions when joining room
      if (roomState.whiteboardActions && roomState.whiteboardActions.length > 0) {
        const drawingPaths: DrawingPath[] = [];
        roomState.whiteboardActions.forEach((action: WhiteboardAction) => {
          if (action.type === 'draw' && action.data) {
            drawingPaths.push(action.data as DrawingPath);
          } else if (action.type === 'clear') {
            drawingPaths.length = 0; // Clear all paths
          } else if (action.type === 'undo' && drawingPaths.length > 0) {
            drawingPaths.pop(); // Remove last path
          }
        });
        setPaths(drawingPaths);
      }
    };

    socketService.onWhiteboardAction(handleWhiteboardAction);
    socketService.onRoomStateUpdate(handleRoomStateUpdate);

    return () => {
      // Socket.IO handles cleanup automatically
    };
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    // Set canvas size
    canvas.width = canvas.offsetWidth;
    canvas.height = canvas.offsetHeight;

    // Clear canvas
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // Redraw all paths
    paths.forEach(path => {
      if (path.points.length < 2) return;

      ctx.strokeStyle = path.color;
      ctx.lineWidth = path.width;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';

      if (path.tool === 'eraser') {
        ctx.globalCompositeOperation = 'destination-out';
      } else {
        ctx.globalCompositeOperation = 'source-over';
      }

      ctx.beginPath();
      ctx.moveTo(path.points[0].x, path.points[0].y);
      
      for (let i = 1; i < path.points.length; i++) {
        ctx.lineTo(path.points[i].x, path.points[i].y);
      }
      
      ctx.stroke();
    });

    // Reset composite operation
    ctx.globalCompositeOperation = 'source-over';
  }, [paths]);

  const getMousePos = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return { x: 0, y: 0 };

    const rect = canvas.getBoundingClientRect();
    return {
      x: e.clientX - rect.left,
      y: e.clientY - rect.top
    };
  };

  const startDrawing = (e: React.MouseEvent<HTMLCanvasElement>) => {
    if (!isTeacher) return; // Only teacher can draw

    const pos = getMousePos(e);
    setIsDrawing(true);
    setCurrentPath([pos]);
  };

  const draw = (e: React.MouseEvent<HTMLCanvasElement>) => {
    if (!isDrawing || !isTeacher) return;

    const pos = getMousePos(e);
    setCurrentPath(prev => [...prev, pos]);

    // Draw current stroke in real-time
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.strokeStyle = currentTool === 'eraser' ? '#ffffff' : currentColor;
    ctx.lineWidth = currentWidth;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    if (currentTool === 'eraser') {
      ctx.globalCompositeOperation = 'destination-out';
    } else {
      ctx.globalCompositeOperation = 'source-over';
    }

    if (currentPath.length >= 2) {
      const prevPos = currentPath[currentPath.length - 2];
      ctx.beginPath();
      ctx.moveTo(prevPos.x, prevPos.y);
      ctx.lineTo(pos.x, pos.y);
      ctx.stroke();
    }
  };

  const stopDrawing = () => {
    if (!isDrawing || !isTeacher) return;

    setIsDrawing(false);
    
    if (currentPath.length > 1) {
      const newPath: DrawingPath = {
        id: Date.now().toString(),
        points: currentPath,
        color: currentColor,
        width: currentWidth,
        tool: currentTool === 'eraser' ? 'eraser' : 'pen',
        userId: user.id,
        timestamp: Date.now()
      };

      setPaths(prev => [...prev, newPath]);
      
      // Broadcast the drawing action to other users
      const whiteboardAction: WhiteboardAction = {
        id: Date.now().toString(),
        type: 'draw',
        data: newPath,
        timestamp: Date.now(),
        userId: user.id,
        userName: user.name
      };
      
      socketService.sendWhiteboardAction(whiteboardAction);
    }
    
    setCurrentPath([]);
  };

  const clearCanvas = () => {
    if (!isTeacher) return;
    setPaths([]);
    
    // Broadcast the clear action to other users
    const whiteboardAction: WhiteboardAction = {
      id: Date.now().toString(),
      type: 'clear',
      data: null,
      timestamp: Date.now(),
      userId: user.id,
      userName: user.name
    };
    
    socketService.sendWhiteboardAction(whiteboardAction);
  };

  const undo = () => {
    if (!isTeacher) return;
    setPaths(prev => prev.slice(0, -1));
    
    // Broadcast the undo action to other users
    const whiteboardAction: WhiteboardAction = {
      id: Date.now().toString(),
      type: 'undo',
      data: null,
      timestamp: Date.now(),
      userId: user.id,
      userName: user.name
    };
    
    socketService.sendWhiteboardAction(whiteboardAction);
  };

  return (
    <div className="whiteboard-container">
      {isTeacher && (
        <div className="whiteboard-toolbar">
          <div className="tool-group">
            <button 
              className={`tool-button ${currentTool === 'pen' ? 'active' : ''}`}
              onClick={() => setCurrentTool('pen')}
              title="Bút vẽ"
            >
              <Pen size={18} />
            </button>
            <button 
              className={`tool-button ${currentTool === 'eraser' ? 'active' : ''}`}
              onClick={() => setCurrentTool('eraser')}
              title="Tẩy"
            >
              <Eraser size={18} />
            </button>
            <button 
              className={`tool-button ${currentTool === 'text' ? 'active' : ''}`}
              onClick={() => setCurrentTool('text')}
              title="Văn bản"
            >
              <Type size={18} />
            </button>
            <button 
              className={`tool-button ${currentTool === 'rectangle' ? 'active' : ''}`}
              onClick={() => setCurrentTool('rectangle')}
              title="Hình chữ nhật"
            >
              <Square size={18} />
            </button>
            <button 
              className={`tool-button ${currentTool === 'circle' ? 'active' : ''}`}
              onClick={() => setCurrentTool('circle')}
              title="Hình tròn"
            >
              <Circle size={18} />
            </button>
          </div>

          <div className="tool-group">
            <div className="color-palette">
              <Palette size={18} />
              <div className="colors">
                {colors.map(color => (
                  <button
                    key={color}
                    className={`color-button ${currentColor === color ? 'active' : ''}`}
                    style={{ backgroundColor: color }}
                    onClick={() => setCurrentColor(color)}
                  />
                ))}
              </div>
            </div>
          </div>

          <div className="tool-group">
            <div className="width-selector">
              <span>Độ dày:</span>
              <select 
                value={currentWidth} 
                onChange={(e) => setCurrentWidth(Number(e.target.value))}
              >
                {widths.map(width => (
                  <option key={width} value={width}>{width}px</option>
                ))}
              </select>
            </div>
          </div>

          <div className="tool-group">
            <button 
              className="tool-button"
              onClick={undo}
              title="Hoàn tác"
            >
              <Undo size={18} />
            </button>
            <button 
              className="tool-button"
              onClick={clearCanvas}
              title="Xóa tất cả"
            >
              <Trash2 size={18} />
            </button>
          </div>
        </div>
      )}

      <div className="whiteboard-canvas-container">
        <canvas
          ref={canvasRef}
          className="whiteboard-canvas"
          onMouseDown={startDrawing}
          onMouseMove={draw}
          onMouseUp={stopDrawing}
          onMouseLeave={stopDrawing}
        />
        
        {!isTeacher && (
          <div className="viewer-overlay">
            {/* <div className="viewer-info">
              <Eye size={24} />
              <span>Chế độ xem - Chỉ giáo viên mới có thể vẽ</span>
            </div> */}
          </div>
        )}
      </div>
    </div>
  );
};

export default Whiteboard;
