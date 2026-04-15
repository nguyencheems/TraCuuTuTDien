// --- Các hàm xử lý Modal ---
function openModal(modalId) {
    document.getElementById(modalId).style.display = 'block';
    // Xóa trắng input và message khi mở modal
    const modal = document.getElementById(modalId);
    modal.querySelectorAll('input').forEach(inp => inp.value = '');
    modal.querySelectorAll('.result-msg').forEach(msg => msg.innerText = '');
}

function closeModal(modalId) {
    document.getElementById(modalId).style.display = 'none';
}

// Đóng modal khi click ra ngoài vùng nội dung modal
window.onclick = function(event) {
    if (event.target.classList.contains('modal')) {
        event.target.style.display = "none";
    }
}

function showModalResult(elementId, msg, isError = false) {
    const el = document.getElementById(elementId);
    el.style.color = isError ? '#dc3545' : '#28a745';
    el.innerText = msg;
}

// --- D3.js Vẽ Cây ---
function updateTrieView(treeData) {
    const svg = d3.select("#trie-svg");
    svg.selectAll("*").remove(); 

    if (!treeData || treeData.children.length === 0) return;

    const width = 450;
    const height = 450;
    const margin = {top: 50, right: 30, bottom: 50, left: 30};

    const root = d3.hierarchy(treeData);
    const treeLayout = d3.tree().size([width - margin.left - margin.right, height - margin.top - margin.bottom]);
    treeLayout(root);

    const g = svg.append("g").attr("transform", `translate(${margin.left},${margin.top})`);

    svg.append("defs").append("marker")
        .attr("id", "arrow")
        .attr("viewBox", "0 -5 10 10")
        .attr("refX", 32)
        .attr("refY", 0)
        .attr("markerWidth", 6)
        .attr("markerHeight", 6)
        .attr("orient", "auto")
        .append("path")
        .attr("d", "M0,-5L10,0L0,5")
        .attr("fill", "#00b300");

    const links = g.selectAll(".linkGroup")
        .data(root.links())
        .enter().append("g");

    links.append("path")
        .attr("class", "link")
        .attr("d", d3.linkVertical().x(d => d.x).y(d => d.y))
        .attr("stroke", "#00b300")
        .attr("stroke-width", 2)
        .attr("fill", "none")
        .attr("marker-end", "url(#arrow)");

    links.append("text")
        .attr("x", d => (d.source.x + d.target.x) / 2 + 10)
        .attr("y", d => (d.source.y + d.target.y) / 2)
        .attr("fill", "#00b300")
        .style("font-size", "14px")
        .style("font-weight", "bold")
        .style("font-family", "sans-serif")
        .text(d => d.target.data.name.charAt(0));

    const node = g.selectAll(".node")
        .data(root.descendants())
        .enter().append("g")
        .attr("class", "node")
        .attr("transform", d => `translate(${d.x},${d.y})`);

    node.append("circle")
        .attr("r", 28)
        .attr("fill", d => {
            if (d.data.is_deleted) return "#ffe6e6"; // Màu đỏ nhạt nếu đã xóa mềm
            if (d.data.is_end) return "#ccffcc";     // Nền xanh nhạt nếu là từ hợp lệ
            return "#ffffff";                        // Trắng cho node nối
        })
        .attr("stroke", d => {
            if (d.data.is_deleted) return "#dc3545"; // Viền đỏ nếu đã xóa mềm
            return "#00b300";                        // Viền xanh lá mặc định
        })
        .attr("stroke-width", 2);

    node.append("text")
        .attr("dy", 4)
        .attr("text-anchor", "middle")
        .attr("fill", d => {
            if (d.data.is_deleted) return "#dc3545"; // Chữ đỏ nếu đã xóa
            return "#00b300";                        // Chữ xanh lá nếu bình thường
        })
        .style("font-size", "11px")
        .style("font-weight", "bold")
        .style("font-family", "sans-serif")
        .text(d => d.data.name);
}

// --- Gọi API ---
async function addWord() {
    const word = document.getElementById('add-word').value.trim();
    const meaning = document.getElementById('add-meaning').value.trim();
    if (!word || !meaning) return showModalResult('add-result', "Vui lòng nhập từ và nghĩa!", true);

    const res = await fetch('/api/dict', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ word, meaning })
    });
    const data = await res.json();
    showModalResult('add-result', data.message); 
    updateTrieView(data.tree);
    setTimeout(() => closeModal('add-modal'), 1500); 
}

async function searchWord() {
    const word = document.getElementById('search-word').value.trim();
    if (!word) return showModalResult('search-result', "Vui lòng nhập từ cần tìm!", true);

    const res = await fetch(`/api/dict?word=${word}`);
    const data = await res.json();
    if (data.found) showModalResult('search-result', `Nghĩa: ${data.meaning}`);
    else showModalResult('search-result', data.message, true);
}

async function deleteWord() {
    const word = document.getElementById('delete-word').value.trim();
    if (!word) return showModalResult('delete-result', "Vui lòng nhập từ cần xóa!", true);

    const res = await fetch('/api/dict', {
        method: 'DELETE', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ word })
    });
    const data = await res.json();
    showModalResult('delete-result', data.message); 
    updateTrieView(data.tree);
    setTimeout(() => closeModal('delete-modal'), 1500);
}