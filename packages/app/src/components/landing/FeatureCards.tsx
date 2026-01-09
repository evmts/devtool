export default function FeatureCards() {
	return (
		<div class="feature-cards">
			<div class="feature-card">
				<div class="feature-card-icon">
					<svg
						aria-hidden="true"
						width="20"
						height="20"
						viewBox="0 0 24 24"
						fill="none"
						stroke="currentColor"
						stroke-width="2"
						stroke-linecap="round"
						stroke-linejoin="round"
					>
						<path d="M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.77-3.77a6 6 0 0 1-7.94 7.94l-6.91 6.91a2.12 2.12 0 0 1-3-3l6.91-6.91a6 6 0 0 1 7.94-7.94l-3.76 3.76z" />
					</svg>
				</div>
				<h3 class="feature-card-title">Step Debugger</h3>
				<p class="feature-card-desc">Step through any transaction opcode-by-opcode</p>
			</div>

			<div class="feature-card">
				<div class="feature-card-icon">
					<svg
						aria-hidden="true"
						width="20"
						height="20"
						viewBox="0 0 24 24"
						fill="none"
						stroke="currentColor"
						stroke-width="2"
						stroke-linecap="round"
						stroke-linejoin="round"
					>
						<polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2" />
					</svg>
				</div>
				<h3 class="feature-card-title">Simulate</h3>
				<p class="feature-card-desc">Test contract calls before sending</p>
			</div>

			<div class="feature-card">
				<div class="feature-card-icon">
					<svg
						aria-hidden="true"
						width="20"
						height="20"
						viewBox="0 0 24 24"
						fill="none"
						stroke="currentColor"
						stroke-width="2"
						stroke-linecap="round"
						stroke-linejoin="round"
					>
						<rect x="2" y="7" width="20" height="14" rx="2" ry="2" />
						<path d="M16 21V5a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v16" />
					</svg>
				</div>
				<h3 class="feature-card-title">EIP-4337</h3>
				<p class="feature-card-desc">UserOperations are first-class</p>
			</div>
		</div>
	);
}
