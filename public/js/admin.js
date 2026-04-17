function adminLogout() {
    localStorage.removeItem('adminLoggedIn');
    window.location.href = '/';
}

async function loadResults() {
    if (localStorage.getItem('adminLoggedIn') !== 'true') {
        window.location.href = '/login';
        return;
    }
    
    try {
        const response = await fetch('/api/results');
        const data = await response.json();
        
        if (data.success) {
            const results = data.data;
            
            const supResults = results.filter(r => r.position === 'Student Union President');
            const sportsResults = results.filter(r => r.position === 'Sports President');
            const culturalsResults = results.filter(r => r.position === 'Culturals President');
            const academicsResults = results.filter(r => r.position === 'Academics President');
            
            displayResults('sup-results', supResults);
            displayResults('sports-results', sportsResults);
            displayResults('culturals-results', culturalsResults);
            displayResults('academics-results', academicsResults);
        }
    } catch (error) {
        console.error('Error:', error);
        alert('Failed to load results.');
    }
}

function displayResults(containerId, candidates) {
    const container = document.getElementById(containerId);
    container.innerHTML = '';
    
    candidates.forEach(candidate => {
        const div = document.createElement('div');
        div.className = 'candidate-result';
        div.innerHTML = `
            <span class="candidate-name">${candidate.candidate_name}</span>
            <span class="vote-count">${candidate.vote_count} votes</span>
        `;
        container.appendChild(div);
    });
}

document.addEventListener('DOMContentLoaded', function() {
    if (localStorage.getItem('adminLoggedIn') !== 'true') {
        window.location.href = '/login';
        return;
    }
    
    loadResults();
});
