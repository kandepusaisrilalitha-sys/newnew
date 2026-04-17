async function checkElectionStatus() {
    try {
        const response = await fetch('/api/election-status');
        const data = await response.json();
        if (!data.data.is_active) {
            return false;
        }
        return true;
    } catch (error) {
        console.error('Error checking election:', error);
        return false;
    }
}

async function loadCandidates() {
    try {
        const response = await fetch('/api/candidates');
        const data = await response.json();
        
        if (!data.success || !data.data) {
            return {};
        }

        const positions = {};
        window.availablePositions = [];
        const positionIcons = {
            'Student Union President': '🎓',
            'Sports President': '⚽',
            'Culturals President': '🎭',
            'Academics President': '📖'
        };

        data.data.forEach(candidate => {
            if (!positions[candidate.position]) {
                positions[candidate.position] = [];
            }
            positions[candidate.position].push(candidate);
        });

        const container = document.getElementById('positions-container');
        container.innerHTML = '';

        const positionOrder = ['Student Union President', 'Sports President', 'Culturals President', 'Academics President'];

        positionOrder.forEach(position => {
            if (positions[position] && positions[position].length > 0) {
                window.availablePositions.push(position);
                const positionDiv = document.createElement('div');
                positionDiv.className = 'position-voting';
                positionDiv.dataset.position = position;
                
                const icon = positionIcons[position] || '🏆';
                const nameKey = position.toLowerCase().replace(/\s+/g, '');
                
                positionDiv.innerHTML = `
                    <h2><span class="position-icon">${icon}</span> ${position}</h2>
                    <div class="candidates-grid">
                        ${positions[position].map((candidate, index) => `
                            <label class="candidate-vote-card">
                                <input type="radio" name="${nameKey}" value="${candidate.id}" ${index === 0 ? 'required' : ''}>
                                <div class="candidate-vote-content">
                                    <div class="candidate-avatar">${candidate.name.split(' ').map(n => n[0]).join('').substring(0,2)}</div>
                                    <h3>${candidate.name}</h3>
                                    <p class="checkmark">✓</p>
                                </div>
                            </label>
                        `).join('')}
                    </div>
                `;
                
                container.appendChild(positionDiv);
            }
        });
    } catch (error) {
        console.error('Error loading candidates:', error);
    }
}

document.getElementById('votingForm').addEventListener('submit', async function(e) {
    e.preventDefault();
    
    const userId = localStorage.getItem('userId');
    
    if (!userId) {
        alert('Please login to vote.');
        window.location.href = '/student-login';
        return;
    }
    
    const electionActive = await checkElectionStatus();
    if (!electionActive) {
        alert('Elections are currently closed. Please wait for the admin to start the election.');
        return;
    }
    
    const form = e.target;
    const positions = form.querySelectorAll('.position-voting');
    const votes = {};
    
    positions.forEach(positionDiv => {
        const position = positionDiv.dataset.position;
        const input = positionDiv.querySelector('input[type="radio"]:checked');
        if (input) {
            votes[position] = input.value;
        }
    });
    
    const requiredPositions = window.availablePositions || [];
    const missing = requiredPositions.filter(pos => !votes[pos]);
    
    if (missing.length > 0) {
        alert('Please vote for all positions.');
        return;
    }
    
    try {
        const response = await fetch('/api/vote', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({ votes, userId })
        });
        
        const data = await response.json();
        
        if (data.success) {
            localStorage.removeItem('userId');
            showModal('successModal');
        } else {
            document.getElementById('errorMessage').textContent = data.message;
            showModal('errorModal');
        }
    } catch (error) {
        console.error('Error:', error);
        document.getElementById('errorMessage').textContent = 'An error occurred. Please try again.';
        showModal('errorModal');
    }
});

window.addEventListener('load', async function() {
    const userId = localStorage.getItem('userId');
    if (!userId) {
        const infoDiv = document.createElement('div');
        infoDiv.className = 'login-notice';
        infoDiv.innerHTML = '<p>Please <a href="/student-login">login</a> to vote.</p>';
        const votingContent = document.querySelector('.voting-content');
        if (votingContent) {
            votingContent.prepend(infoDiv);
        }
    }
    
    const electionActive = await checkElectionStatus();
    if (!electionActive) {
        const notice = document.createElement('div');
        notice.className = 'election-closed-notice';
        notice.innerHTML = '<p>⚠️ Elections are currently closed. Please wait for the admin to start the election.</p>';
        const pageHeader = document.querySelector('.page-header');
        if (pageHeader) {
            pageHeader.appendChild(notice);
        }
    }
    
    await loadCandidates();
});