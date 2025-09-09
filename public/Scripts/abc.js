// Mobile Menu Toggle
const hamburger = document.getElementById('hamburger');
const navMenu = document.getElementById('navMenu');

if (hamburger && navMenu) {
    hamburger.addEventListener('click', () => {
        hamburger.classList.toggle('active');
        navMenu.classList.toggle('active');
    });
}

// Close mobile menu when clicking on a link
document.querySelectorAll('.nav-link').forEach(link => {
    link.addEventListener('click', () => {
        if (hamburger && navMenu) {
            hamburger.classList.remove('active');
            navMenu.classList.remove('active');
        }
    });
});

// Filter buttons functionality
const filterButtons = document.querySelectorAll('.filter-btn');

filterButtons.forEach(button => {
    button.addEventListener('click', () => {
        // Remove active class from all buttons
        filterButtons.forEach(btn => btn.classList.remove('active'));
        
        // Add active class to clicked button
        button.classList.add('active');
        
        // Filter functionality
        const category = button.getAttribute('data-category');
        const tools = document.querySelectorAll('.tool-card');
        
        tools.forEach(tool => {
            if (category === 'all' || tool.classList.contains(category)) {
                tool.style.display = 'block';
            } else {
                tool.style.display = 'none';
            }
        });
    });
});

// Dropdown functionality for mobile
const dropdowns = document.querySelectorAll('.dropdown');

dropdowns.forEach(dropdown => {
    dropdown.addEventListener('click', (e) => {
        if (window.innerWidth < 992) {
            e.preventDefault();
            dropdown.classList.toggle('active');
        }
    });
});

// Animation on scroll
const fadeElements = document.querySelectorAll('.fade-in');

const observer = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
        if (entry.isIntersecting) {
            entry.target.style.opacity = 1;
        }
    });
}, { threshold: 0.1 });

fadeElements.forEach(element => {
    element.style.opacity = 0;
    element.style.transition = 'opacity 0.6s ease';
    observer.observe(element);
});

// Tool page functionality
const formatOptions = document.querySelectorAll('.format-option');
if (formatOptions.length > 0) {
    formatOptions.forEach(option => {
        option.addEventListener('click', function() {
            formatOptions.forEach(o => o.classList.remove('selected'));
            this.classList.add('selected');
        });
    });
}

// File upload simulation
const dropAreas = document.querySelectorAll('.upload-area');
const fileInputs = document.querySelectorAll('.file-input');
const actionButtons = document.querySelectorAll('.action-btn');

if (dropAreas.length > 0) {
    dropAreas.forEach((dropArea, index) => {
        const fileInput = fileInputs[index];
        const actionButton = actionButtons[index];
        
        // Click on drop area
        dropArea.addEventListener('click', () => {
            fileInput.click();
        });
        
        // File selection
        fileInput.addEventListener('change', function() {
            if (this.files && this.files[0]) {
                const fileName = this.files[0].name;
                dropArea.querySelector('.upload-text').textContent = fileName;
                if (actionButton) {
                    actionButton.disabled = false;
                }
            }
        });
        
        // Drag and drop
        ['dragenter', 'dragover', 'dragleave', 'drop'].forEach(eventName => {
            dropArea.addEventListener(eventName, preventDefaults, false);
        });
        
        function preventDefaults(e) {
            e.preventDefault();
            e.stopPropagation();
        }
        
        ['dragenter', 'dragover'].forEach(eventName => {
            dropArea.addEventListener(eventName, highlight, false);
        });
        
        ['dragleave', 'drop'].forEach(eventName => {
            dropArea.addEventListener(eventName, unhighlight, false);
        });
        
        function highlight() {
            dropArea.classList.add('active');
        }
        
        function unhighlight() {
            dropArea.classList.remove('active');
        }
        
        dropArea.addEventListener('drop', function(e) {
            const dt = e.dataTransfer;
            const files = dt.files;
            fileInput.files = files;
            
            if (files.length > 0) {
                const fileName = files[0].name;
                dropArea.querySelector('.upload-text').textContent = fileName;
                if (actionButton) {
                    actionButton.disabled = false;
                }
            }
        });
    });
}

// Conversion simulation
if (actionButtons.length > 0) {
    actionButtons.forEach(button => {
        button.addEventListener('click', function() {
            if (this.classList.contains('download')) {
                // Download the converted file
                simulateDownload();
            } else {
                // Start conversion
                simulateConversion(this);
            }
        });
    });
}

function simulateConversion(button) {
    const progressContainer = document.querySelector('.progress-container');
    const progressBar = document.querySelector('.progress');
    const progressText = document.querySelector('.progress-text');
    const fileInfo = document.querySelector('.file-info');
    
    if (progressContainer && progressBar && progressText) {
        // Show processing UI
        progressContainer.style.display = 'block';
        button.disabled = true;
        
        let progress = 0;
        const interval = setInterval(() => {
            progress += Math.random() * 5;
            if (progress >= 100) {
                progress = 100;
                clearInterval(interval);
                conversionComplete(button);
            }
            
            progressBar.style.width = progress + '%';
            
            if (progress < 30) {
                progressText.textContent = `Analyzing file... ${Math.round(progress)}%`;
            } else if (progress < 70) {
                progressText.textContent = `Converting... ${Math.round(progress)}%`;
            } else {
                progressText.textContent = `Finalizing... ${Math.round(progress)}%`;
            }
        }, 100);
    }
}

function conversionComplete(button) {
    const progressText = document.querySelector('.progress-text');
    const fileInfo = document.querySelector('.file-info');
    
    if (progressText) {
        progressText.textContent = 'Conversion complete!';
        progressText.style.color = 'var(--success)';
    }
    
    if (fileInfo) {
        fileInfo.style.display = 'block';
    }
    
    // Change button to download
    button.innerHTML = '<i class="fas fa-download"></i> Download Converted File';
    button.classList.add('download');
    button.disabled = false;
}

function simulateDownload() {
    alert('In a real application, this would download your converted file.');
}

// Initialize tool pages
document.addEventListener('DOMContentLoaded', function() {
    // Set active navigation link
    const currentPage = window.location.pathname.split('/').pop();
    const navLinks = document.querySelectorAll('.nav-link');
    
    navLinks.forEach(link => {
        const linkPage = link.getAttribute('href').split('/').pop();
        if (linkPage === currentPage || (currentPage === '' && linkPage === 'index.html')) {
            link.classList.add('active');
        } else {
            link.classList.remove('active');
        }
    });
});