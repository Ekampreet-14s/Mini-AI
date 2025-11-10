
from flask import Flask, render_template, request, jsonify
from collections import deque

app = Flask(__name__)

DIRS = [(0,1),(1,0),(0,-1),(-1,0)]

def reconstruct_path(parents, end):
    path = []
    node = end
    while node in parents and parents[node] is not None:
        path.append(node)
        node = parents[node]
    if not path and end not in parents:
        return []
    path.append(node)
    path.reverse()
    return path

def bfs(start, end, rows, cols, walls):
    queue = deque([start])
    parents = {start: None}
    order = []
    while queue:
        node = queue.popleft()
        order.append(node)
        if node == end:
            break
        r,c = node
        for dr,dc in DIRS:
            nr,nc = r+dr,c+dc
            nxt = (nr,nc)
            if 0 <= nr < rows and 0 <= nc < cols and nxt not in parents and nxt not in walls:
                parents[nxt] = node
                queue.append(nxt)
    path = reconstruct_path(parents, end)
    return { "order": order, "path": path, "visited_count": len(parents) }

def dfs(start, end, rows, cols, walls):
    stack = [start]
    parents = {start: None}
    order = []
    while stack:
        node = stack.pop()
        if node in order:
            continue
        order.append(node)
        if node == end:
            break
        r,c = node
        for dr,dc in DIRS:
            nr,nc = r+dr,c+dc
            nxt = (nr,nc)
            if 0 <= nr < rows and 0 <= nc < cols and nxt not in parents and nxt not in walls:
                parents[nxt] = node
                stack.append(nxt)
    path = reconstruct_path(parents, end)
    return { "order": order, "path": path, "visited_count": len(parents) }

def iddfs(start, end, rows, cols, walls, max_depth=1000):
    def dls(node, depth, parents, visited, order):
        order.append(node)
        if node == end:
            return True
        if depth == 0:
            return False
        r,c = node
        for dr,dc in DIRS:
            nr,nc = r+dr,c+dc
            nxt = (nr,nc)
            if 0 <= nr < rows and 0 <= nc < cols and nxt not in visited and nxt not in walls:
                parents[nxt] = node
                visited.add(nxt)
                if dls(nxt, depth-1, parents, visited, order):
                    return True
        return False

    for depth in range(max_depth):
        parents = {start: None}
        visited = {start}
        order = []
        found = dls(start, depth, parents, visited, order)
        if found:
            path = reconstruct_path(parents, end)
            return { "order": order, "path": path, "visited_count": len(visited), "depth_limit": depth }
    return { "order": [], "path": [], "visited_count": 0 }

@app.route('/')
def index():
    return render_template('index.html')

@app.route('/run', methods=['POST'])
def run():
    data = request.get_json()
    algorithm = data.get('algorithm')
    start = tuple(data.get('start'))
    end = tuple(data.get('end'))
    walls = set(tuple(w) for w in data.get('walls', []))
    rows = int(data.get('rows', 20))
    cols = int(data.get('cols', 30))
    speed = float(data.get('speed', 40))

    if algorithm == 'BFS':
        res = bfs(start,end,rows,cols,walls)
    elif algorithm == 'DFS':
        res = dfs(start,end,rows,cols,walls)
    else:
        res = iddfs(start,end,rows,cols,walls,max_depth=rows*cols)

    return jsonify(res)

if __name__ == '__main__':
    app.run(debug=True)
