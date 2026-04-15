import os
from flask import Flask, request, jsonify, send_from_directory

app = Flask(__name__, static_folder='.', static_url_path='')

class RadixNode:
    def __init__(self):
        self.edges = {}  # label -> RadixNode
        self.is_end = False
        self.is_deleted = False # Cờ đánh dấu đã xóa (soft delete)
        self.meaning = None

class RadixTrie:
    def __init__(self):
        self.root = RadixNode()

    def insert(self, word, meaning):
        self._insert(self.root, word, meaning)

    def _insert(self, node, word, meaning):
        if not word:
            node.is_end = True
            node.is_deleted = False # Khôi phục trạng thái nếu trước đó đã bị xóa
            node.meaning = meaning
            return

        for label, child in list(node.edges.items()):
            # Tìm prefix chung
            i = 0
            while i < len(word) and i < len(label) and word[i] == label[i]:
                i += 1
            
            if i > 0:
                if i == len(label):
                    self._insert(child, word[i:], meaning)
                else:
                    # Tách nhánh (Split)
                    split_node = RadixNode()
                    
                    # Con cũ
                    rem_label = label[i:]
                    split_node.edges[rem_label] = child
                    
                    # Con mới
                    rem_word = word[i:]
                    if rem_word:
                        new_node = RadixNode()
                        new_node.is_end = True
                        new_node.is_deleted = False
                        new_node.meaning = meaning
                        split_node.edges[rem_word] = new_node
                    else:
                        split_node.is_end = True
                        split_node.is_deleted = False
                        split_node.meaning = meaning
                    
                    del node.edges[label]
                    node.edges[label[:i]] = split_node
                return

        # Nếu không có prefix chung nào
        new_node = RadixNode()
        new_node.is_end = True
        new_node.is_deleted = False
        new_node.meaning = meaning
        node.edges[word] = new_node

    def search(self, word):
        node = self.root
        while word:
            found = False
            for label, child in node.edges.items():
                if word.startswith(label):
                    word = word[len(label):]
                    node = child
                    found = True
                    break
            if not found: return None
        # Chỉ trả ra nghĩa nếu node là kết thúc và CHƯA bị xóa
        return node.meaning if (node.is_end and not node.is_deleted) else None

    def delete(self, word):
        # Soft delete: Thay vì đệ quy nén cây, ta đi tìm node cuối và đánh dấu xóa
        node = self.root
        while word:
            found = False
            for label, child in node.edges.items():
                if word.startswith(label):
                    word = word[len(label):]
                    node = child
                    found = True
                    break
            if not found: return False
        
        # Nếu tìm thấy và node đó đang là từ hợp lệ (is_end=True, is_deleted=False)
        if node.is_end and not node.is_deleted:
            node.is_deleted = True
            return True
        return False

    def get_tree_data(self, node=None, label="ROOT"):
        if node is None: node = self.root
        children_data = []
        for child_label, child in node.edges.items():
            children_data.append(self.get_tree_data(child, child_label))
        return {
            "name": label,
            "is_end": node.is_end,
            "is_deleted": node.is_deleted,
            "children": children_data
        }

trie = RadixTrie()

@app.route('/')
def index():
    return send_from_directory('.', 'index.html')

@app.route('/api/dict', methods=['POST', 'DELETE', 'GET'])
def handle_dict():
    if request.method == 'POST':
        data = request.json
        trie.insert(data['word'].upper(), data['meaning']) 
        return jsonify({"message": f"Đã thêm '{data['word']}'", "tree": trie.get_tree_data()})
    
    elif request.method == 'DELETE':
        word = request.json['word'].upper()
        success = trie.delete(word)
        msg = f"Đã xóa '{word}'" if success else f"Không tìm thấy '{word}'"
        return jsonify({"message": msg, "tree": trie.get_tree_data()})
    
    elif request.method == 'GET':
        word = request.args.get('word', '').upper()
        meaning = trie.search(word)
        if meaning:
            return jsonify({"found": True, "meaning": meaning})
        return jsonify({"found": False, "message": "Không tìm thấy từ này hoặc đã bị xóa."})

if __name__ == '__main__':
    app.run(debug=True)